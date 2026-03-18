package com.backend.global.ssafy;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.service.AccountTransactionService;
import com.backend.domain.card.service.CardService;
import com.backend.domain.card.service.CardTransactionService;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.dto.RecoveryPayloads;
import com.backend.global.ssafy.entity.FailedTransaction;
import com.backend.global.ssafy.entity.PendingTransaction;
import com.backend.global.ssafy.repository.FailedTransactionRepository;
import com.backend.global.ssafy.repository.PendingTransactionRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SsafyRecoveryService {

    private static final DateTimeFormatter BASIC_DATE = DateTimeFormatter.BASIC_ISO_DATE;

    private final FailedTransactionRepository failedTransactionRepository;
    private final PendingTransactionRepository pendingTransactionRepository;
    private final AccountTransactionService accountTransactionService;
    private final CardTransactionService cardTransactionService;
    private final CardService cardService;
    private final UserQueryService userQueryService;
    private final SsafyApiClient ssafyApiClient;
    private final ObjectMapper objectMapper;

    @Transactional
    public void retryFailedTransactions() {
        failedTransactionRepository.findAllByStatusOrderByCreatedAtAsc("PENDING")
                .forEach(this::retryFailedTransaction);
    }

    @Transactional
    public void resolvePendingTransactions() {
        pendingTransactionRepository.findAllByStatusOrderByCreatedAtAsc("TIMEOUT")
                .forEach(this::resolvePendingTransaction);
    }

    private void retryFailedTransaction(FailedTransaction failedTransaction) {
        try {
            switch (failedTransaction.getTransactionType()) {
                case "TRANSFER" -> recoverTransfer(failedTransaction);
                case "CARD_PAYMENT" -> recoverCardPayment(failedTransaction);
                case "CARD_REGISTRATION" -> recoverCardRegistration(failedTransaction);
                case "CARD_CANCELLATION" -> recoverCardCancellation(failedTransaction);
                case "ACCOUNT_VERIFICATION" -> recoverAccountVerification(failedTransaction);
                default -> failedTransaction.markFailed();
            }
            failedTransaction.markResolved();
        } catch (Exception e) {
            failedTransaction.increaseRetryCount();
            log.warn("실패 거래 복구에 실패했습니다. id={}, type={}", failedTransaction.getFailedTransactionId(), failedTransaction.getTransactionType(), e);
            if (failedTransaction.getRetryCount() >= 3) {
                failedTransaction.markFailed();
            }
        }
    }

    private void resolvePendingTransaction(PendingTransaction pendingTransaction) {
        try {
            boolean resolved = switch (pendingTransaction.getTransactionType()) {
                case "TRANSFER" -> resolvePendingTransfer(pendingTransaction);
                case "CARD_PAYMENT" -> resolvePendingCardPayment(pendingTransaction);
                default -> false;
            };
            if (resolved) {
                pendingTransaction.markResolved();
                return;
            }
        } catch (Exception e) {
            log.warn("보류 거래 확인에 실패했습니다. id={}, type={}", pendingTransaction.getPendingTransactionId(), pendingTransaction.getTransactionType(), e);
        }

        if (isExpired(pendingTransaction.getCreatedAt())) {
            pendingTransaction.markFailed();
        }
    }

    private void recoverTransfer(FailedTransaction failedTransaction) throws JsonProcessingException {
        RecoveryPayloads.TransferRecoveryRequest request = objectMapper.readValue(
                failedTransaction.getRequestData(),
                RecoveryPayloads.TransferRecoveryRequest.class
        );
        SsafyApiClient.TransferResult result = objectMapper.readValue(
                failedTransaction.getSsafyResponse(),
                SsafyApiClient.TransferResult.class
        );
        accountTransactionService.saveTransferResult(request.accountId(), request.request(), result);
    }

    private void recoverCardPayment(FailedTransaction failedTransaction) throws JsonProcessingException {
        RecoveryPayloads.CardPaymentRecoveryRequest request = objectMapper.readValue(
                failedTransaction.getRequestData(),
                RecoveryPayloads.CardPaymentRecoveryRequest.class
        );
        SsafyApiClient.CardPaymentResult result = objectMapper.readValue(
                failedTransaction.getSsafyResponse(),
                SsafyApiClient.CardPaymentResult.class
        );
        cardService.recoverPayment(request.cardNo(), request.meetingId(), result);
    }

    private void recoverCardRegistration(FailedTransaction failedTransaction) throws JsonProcessingException {
        RecoveryPayloads.CardRegistrationRecoveryRequest request = objectMapper.readValue(
                failedTransaction.getRequestData(),
                RecoveryPayloads.CardRegistrationRecoveryRequest.class
        );
        User user = userQueryService.getByIdOrThrow(request.userId());
        SsafyApiClient.CardRegistrationResult result = objectMapper.readValue(
                failedTransaction.getSsafyResponse(),
                SsafyApiClient.CardRegistrationResult.class
        );
        cardTransactionService.saveRegisteredCard(user, result.cardNo(), request.cvc(), request.withdrawalAccountNo(), request.cardName(), result);
    }

    private void recoverCardCancellation(FailedTransaction failedTransaction) throws JsonProcessingException {
        RecoveryPayloads.CardCancellationRecoveryRequest request = objectMapper.readValue(
                failedTransaction.getRequestData(),
                RecoveryPayloads.CardCancellationRecoveryRequest.class
        );
        cardTransactionService.saveCancellation(request.paymentUniqueNo());
    }

    private void recoverAccountVerification(FailedTransaction failedTransaction) throws JsonProcessingException {
        RecoveryPayloads.AccountVerificationRecoveryRequest request = objectMapper.readValue(
                failedTransaction.getRequestData(),
                RecoveryPayloads.AccountVerificationRecoveryRequest.class
        );
        accountTransactionService.markAccountVerified(request.accountId());
    }

    private boolean resolvePendingCardPayment(PendingTransaction pendingTransaction) throws JsonProcessingException {
        RecoveryPayloads.CardPaymentRecoveryRequest request = objectMapper.readValue(
                pendingTransaction.getRequestData(),
                RecoveryPayloads.CardPaymentRecoveryRequest.class
        );
        // 카드 결제는 거래내역 조회 API가 없으므로 복구 불가능 — 만료 처리로 위임한다.
        return false;
    }

    private boolean resolvePendingTransfer(PendingTransaction pendingTransaction) throws JsonProcessingException {
        RecoveryPayloads.TransferRecoveryRequest request = objectMapper.readValue(
                pendingTransaction.getRequestData(),
                RecoveryPayloads.TransferRecoveryRequest.class
        );
        Account account = accountTransactionService.getAccount(request.accountId());
        LocalDate startDate = pendingTransaction.getCreatedAt() != null
                ? pendingTransaction.getCreatedAt().toLocalDate()
                : LocalDate.now().minusDays(1);
        for (SsafyApiClient.TransactionHistoryItem item : ssafyApiClient.inquireTransactionHistoryList(
                account.getUser().getUserKey(),
                request.request().withdrawalAccountNo(),
                startDate.format(BASIC_DATE),
                LocalDate.now().format(BASIC_DATE),
                "A",
                "DESC"
        )) {
            if (!"2".equals(item.transactionType())) {
                continue;
            }
            if (!request.request().depositAccountNo().equals(item.transactionAccountNo())) {
                continue;
            }
            if (!request.request().transactionBalance().equals(item.transactionBalance())) {
                continue;
            }
            accountTransactionService.saveTransferResult(
                    request.accountId(),
                    request.request(),
                    new SsafyApiClient.TransferResult(
                            item.transactionUniqueNo(),
                            item.transactionDate(),
                            item.transactionTime(),
                            item.transactionBalance(),
                            item.transactionAfterBalance(),
                            item.transactionSummary()
                    )
            );
            return true;
        }
        return false;
    }

    private boolean isExpired(LocalDateTime createdAt) {
        if (createdAt == null) {
            return false;
        }
        return createdAt.isBefore(LocalDateTime.now().minusDays(1));
    }
}
