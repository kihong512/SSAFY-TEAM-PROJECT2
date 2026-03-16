package com.backend.domain.card.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.domain.card.dto.CardDto;
import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.card.entity.CardProduct;
import com.backend.domain.card.entity.UserCard;
import com.backend.domain.card.repository.CardPaymentRepository;
import com.backend.domain.card.repository.CardProductRepository;
import com.backend.domain.card.repository.UserCardRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.global.ssafy.SsafyApiException;
import com.backend.global.ssafy.dto.RecoveryPayloads;
import com.backend.global.ssafy.entity.FailedTransaction;
import com.backend.global.ssafy.entity.PendingTransaction;
import com.backend.global.ssafy.repository.FailedTransactionRepository;
import com.backend.global.ssafy.repository.PendingTransactionRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CardService {

    private final UserCardRepository userCardRepository;
    private final CardPaymentRepository cardPaymentRepository;
    private final CardProductRepository cardProductRepository;
    private final AccountRepository accountRepository;
    private final AccountTransactionRepository accountTransactionRepository;
    private final UserQueryService userQueryService;
    private final MeetingService meetingService;
    private final NotificationService notificationService;
    private final SsafyApiClient ssafyApiClient;
    private final ApplicationEventPublisher applicationEventPublisher;
    private final FailedTransactionRepository failedTransactionRepository;
    private final PendingTransactionRepository pendingTransactionRepository;
    private final ObjectMapper objectMapper;

    public List<CardDto.CardItem> getMyCards(Long userId) {
        return userCardRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE")
                .stream()
                .map(CardDto.CardItem::from)
                .toList();
    }

    @Transactional
    public void registerCard(Long userId, CardDto.RegisterRequest request) {
        if (userCardRepository.existsByCardNoAndStatus(request.cardNo(), "ACTIVE")) {
            throw new BusinessException(ErrorCode.CARD_ALREADY_REGISTERED);
        }
        User user = userQueryService.getByIdOrThrow(userId);
        try {
            SsafyApiClient.CardRegistrationResult result = ssafyApiClient.registerCard(user.getUserKey(), request.cardNo(), request.cvc(), request.withdrawalAccountNo());
            CardProduct cardProduct = cardProductRepository.findAll().stream()
                    .findFirst()
                    .orElseGet(() -> cardProductRepository.save(CardProduct.create(
                            "DEFAULT-CARD",
                            "001",
                            result.issuerName(),
                            result.cardName(),
                            "기본 카드 상품",
                            0L,
                            0L
                    )));
            userCardRepository.save(UserCard.create(
                    cardProduct,
                    user,
                    result.cardNo(),
                    request.cvc(),
                    result.expiryDate(),
                    request.withdrawalAccountNo(),
                    request.cardName(),
                    1
            ));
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

    @Transactional
    public CardDto.PaymentResponse pay(Long userId, String cardNo, CardDto.PaymentRequest request) {
        UserCard userCard = userCardRepository.findByCardNoAndUserUserIdAndStatus(cardNo, userId, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.CARD_NOT_FOUND));
        User user = userQueryService.getByIdOrThrow(userId);
        Meeting meeting = request.meetingId() != null ? meetingService.ensureActiveMember(userId, request.meetingId()) : null;
        SsafyApiClient.CardPaymentResult result = null;
        try {
            result = ssafyApiClient.payCard(user.getUserKey(), cardNo, request.amount(), request.merchantName());
            CardPayment payment = persistApprovedPayment(userCard, meeting, result);
            return CardDto.PaymentResponse.from(payment);
        } catch (SsafyApiException e) {
            if ("TIMEOUT".equalsIgnoreCase(e.getCode())) {
                pendingTransactionRepository.save(PendingTransaction.create(
                        "CARD_PAYMENT",
                        safeJson(new RecoveryPayloads.CardPaymentRecoveryRequest(cardNo, request.meetingId())),
                        "TIMEOUT"
                ));
            }
            throw mapSsafyException(e);
        } catch (Exception e) {
            failedTransactionRepository.save(FailedTransaction.create(
                    "CARD_PAYMENT",
                    safeJson(result),
                    safeJson(new RecoveryPayloads.CardPaymentRecoveryRequest(cardNo, request.meetingId())),
                    e.getMessage()
            ));
            throw new BusinessException(ErrorCode.LOCAL_SAVE_FAILED, "카드 결제 후 로컬 저장에 실패했습니다.");
        }
    }

    @Transactional
    public void cancelPayment(Long userId, String paymentUniqueNo) {
        CardPayment payment = cardPaymentRepository.findByTransactionUniqueNo(paymentUniqueNo)
                .orElseThrow(() -> new BusinessException(ErrorCode.CARD_PAYMENT_NOT_FOUND));
        if (!payment.getUserCard().getUser().getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        try {
            ssafyApiClient.cancelCardPayment(payment.getUserCard().getUser().getUserKey(), paymentUniqueNo);
            payment.cancel();
            mirrorRefundTransaction(payment);
        } catch (SsafyApiException e) {
            throw mapSsafyException(e);
        }
    }

    public CardPayment getPayment(Long paymentId) {
        return cardPaymentRepository.findById(paymentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.CARD_PAYMENT_NOT_FOUND));
    }

    @Transactional
    public void recoverPayment(String cardNo, Long meetingId, SsafyApiClient.CardPaymentResult result) {
        UserCard userCard = userCardRepository.findByCardNoAndStatus(cardNo, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.CARD_NOT_FOUND));
        Meeting meeting = meetingId != null ? meetingService.getMeetingEntity(meetingId) : null;
        persistApprovedPayment(userCard, meeting, result);
    }

    private CardPayment persistApprovedPayment(UserCard userCard, Meeting meeting, SsafyApiClient.CardPaymentResult result) {
        return cardPaymentRepository.findByTransactionUniqueNo(result.paymentUniqueNo())
                .orElseGet(() -> {
                    Account linkedAccount = resolveLinkedAccount(userCard, meeting);
                    CardPayment payment = cardPaymentRepository.save(CardPayment.create(
                            userCard,
                            linkedAccount,
                            meeting,
                            result.paymentUniqueNo(),
                            result.transactionDate(),
                            result.transactionTime(),
                            result.amount(),
                            result.merchantId(),
                            result.merchantName(),
                            result.categoryId(),
                            result.categoryName()
                    ));
                    mirrorAccountTransaction(linkedAccount, payment);
                    applicationEventPublisher.publishEvent(new CardPaymentCompletedEvent(payment.getCardPaymentId()));
                    return payment;
                });
    }

    private Account resolveLinkedAccount(UserCard userCard, Meeting meeting) {
        if (meeting != null && meeting.getMeetingAccount() != null) {
            return meeting.getMeetingAccount();
        }
        return accountRepository.findByAccountNoAndStatus(userCard.getWithdrawalAccountNo(), "ACTIVE").orElse(null);
    }

    private void mirrorAccountTransaction(Account account, CardPayment payment) {
        if (account == null) {
            return;
        }
        long afterBalance = Math.max(account.getAccountBalance() - payment.getPaymentBalance(), 0L);
        accountTransactionRepository.save(AccountTransaction.create(
                account,
                payment.getTransactionUniqueNo(),
                payment.getTransactionDate(),
                payment.getTransactionTime(),
                "2",
                "출금",
                account.getAccountNo(),
                payment.getPaymentBalance(),
                afterBalance,
                payment.getMerchantName(),
                payment.getCategoryName(),
                payment.getMerchantName()
        ));
        account.updateBalance(afterBalance);
    }

    private void mirrorRefundTransaction(CardPayment payment) {
        Account account = payment.getAccount();
        if (account == null) {
            return;
        }
        long afterBalance = account.getAccountBalance() + payment.getPaymentBalance();
        accountTransactionRepository.save(AccountTransaction.create(
                account,
                payment.getTransactionUniqueNo() + "-CANCEL",
                payment.getTransactionDate(),
                payment.getTransactionTime(),
                "1",
                "입금",
                account.getAccountNo(),
                payment.getPaymentBalance(),
                afterBalance,
                "카드 결제 취소",
                payment.getCategoryName(),
                payment.getMerchantName()
        ));
        account.updateBalance(afterBalance);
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
