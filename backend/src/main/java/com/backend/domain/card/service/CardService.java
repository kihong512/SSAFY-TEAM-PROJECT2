package com.backend.domain.card.service;

import com.backend.domain.card.dto.request.PaymentRequest;
import com.backend.domain.card.dto.request.RegisterRequest;
import com.backend.domain.card.dto.response.CardItem;
import com.backend.domain.card.dto.response.PaymentResponse;
import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.card.entity.UserCard;
import com.backend.domain.card.repository.CardPaymentRepository;
import com.backend.domain.card.repository.UserCardRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.dto.RecoveryPayloads;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.global.ssafy.SsafyApiException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CardService {

    private final UserCardRepository userCardRepository;
    private final CardPaymentRepository cardPaymentRepository;
    private final CardTransactionService cardTransactionService;
    private final UserQueryService userQueryService;
    private final MeetingService meetingService;
    private final NotificationService notificationService;
    private final SsafyApiClient ssafyApiClient;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<CardItem> getMyCards(Long userId) {
        return userCardRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE")
                .stream()
                .map(CardItem::from)
                .toList();
    }

    public void registerCard(Long userId, RegisterRequest request) {
        if (userCardRepository.existsByCardNoAndStatus(request.cardNo(), "ACTIVE")) {
            throw new BusinessException(ErrorCode.CARD_ALREADY_REGISTERED);
        }
        User user = userQueryService.getByIdOrThrow(userId);
        try {
            SsafyApiClient.CardRegistrationResult result = ssafyApiClient.registerCard(user.getUserKey(), request.cardNo(), request.cvc(), request.withdrawalAccountNo());
            try {
                cardTransactionService.saveRegisteredCard(user, result.cardNo(), request.cvc(), request.withdrawalAccountNo(), request.cardName(), result);
            } catch (Exception e) {
                cardTransactionService.saveFailedTransaction(
                        "CARD_REGISTRATION",
                        safeJson(result),
                        safeJson(new RecoveryPayloads.CardRegistrationRecoveryRequest(result.cardNo(), request.cvc(), request.withdrawalAccountNo(), request.cardName(), userId)),
                        e.getMessage()
                );
                throw new BusinessException(ErrorCode.LOCAL_SAVE_FAILED, "카드 등록 후 로컬 저장에 실패했습니다.");
            }
            notificationService.send(userId, "CARD_ISSUED", "카드 발급 완료", "신청하신 카드가 발급되었습니다.", "/mypage/cards");
        } catch (SsafyApiException e) {
            throw mapSsafyException(e);
        }
    }

    @Transactional
    public void deleteCard(Long userId, String cardNo) {
        UserCard userCard = userCardRepository.findByCardNoAndUserUserIdAndStatus(cardNo, userId, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.CARD_NOT_FOUND));
        userCard.delete();
    }

    public PaymentResponse pay(Long userId, String cardNo, PaymentRequest request) {
        UserCard userCard = userCardRepository.findByCardNoAndUserUserIdAndStatusWithUser(cardNo, userId, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.CARD_NOT_FOUND));

        User user = userCard.getUser();

        Meeting meeting = request.meetingId() != null ? meetingService.ensureActiveMember(userId, request.meetingId()) : null;
        SsafyApiClient.CardPaymentResult result = null;
        try {
            result = ssafyApiClient.payCard(user.getUserKey(), cardNo, request.amount(), request.merchantName());
            CardPayment payment = cardTransactionService.persistApprovedPayment(userCard, meeting, result);
            return PaymentResponse.from(payment);
        } catch (SsafyApiException e) {
            if ("TIMEOUT".equalsIgnoreCase(e.getCode())) {
                cardTransactionService.savePendingTransaction(
                        "CARD_PAYMENT",
                        safeJson(new RecoveryPayloads.CardPaymentRecoveryRequest(cardNo, request.meetingId()))
                );
            }
            throw mapSsafyException(e);
        } catch (Exception e) {
            cardTransactionService.saveFailedTransaction(
                    "CARD_PAYMENT",
                    safeJson(result),
                    safeJson(new RecoveryPayloads.CardPaymentRecoveryRequest(cardNo, request.meetingId())),
                    e.getMessage()
            );
            throw new BusinessException(ErrorCode.LOCAL_SAVE_FAILED, "카드 결제 후 로컬 저장에 실패했습니다.");
        }
    }

    public void cancelPayment(Long userId, String paymentUniqueNo) {
        CardPayment payment = cardPaymentRepository.findByTransactionUniqueNoWithUser(paymentUniqueNo)
                .orElseThrow(() -> new BusinessException(ErrorCode.CARD_PAYMENT_NOT_FOUND));
        if (!payment.getUserCard().getUser().getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        try {
            ssafyApiClient.cancelCardPayment(payment.getUserCard().getUser().getUserKey(), paymentUniqueNo);
            try {
                cardTransactionService.saveCancellation(paymentUniqueNo);
            } catch (Exception e) {
                cardTransactionService.saveFailedTransaction(
                        "CARD_CANCELLATION",
                        "{}",
                        safeJson(new RecoveryPayloads.CardCancellationRecoveryRequest(paymentUniqueNo)),
                        e.getMessage()
                );
                throw new BusinessException(ErrorCode.LOCAL_SAVE_FAILED, "카드 결제 취소 후 로컬 저장에 실패했습니다.");
            }
        } catch (SsafyApiException e) {
            throw mapSsafyException(e);
        }
    }

    @Transactional(readOnly = true)
    public CardPayment getPayment(Long paymentId) {
        return cardPaymentRepository.findById(paymentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.CARD_PAYMENT_NOT_FOUND));
    }

    @Transactional
    public void recoverPayment(String cardNo, Long meetingId, SsafyApiClient.CardPaymentResult result) {
        UserCard userCard = userCardRepository.findByCardNoAndStatus(cardNo, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.CARD_NOT_FOUND));
        Meeting meeting = meetingId != null ? meetingService.getMeetingEntity(meetingId) : null;
        cardTransactionService.persistApprovedPayment(userCard, meeting, result);
    }

    private BusinessException mapSsafyException(SsafyApiException exception) {
        if ("TIMEOUT".equalsIgnoreCase(exception.getCode())) {
            return new BusinessException(ErrorCode.SSAFY_TIMEOUT, exception.getMessage());
        }
        return new BusinessException(ErrorCode.SSAFY_API_ERROR, exception.getMessage());
    }

    private String safeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return "{}";
        }
    }
}
