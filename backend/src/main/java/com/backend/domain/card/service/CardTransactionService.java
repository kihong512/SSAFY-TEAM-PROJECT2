package com.backend.domain.card.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.card.entity.CardProduct;
import com.backend.domain.card.entity.UserCard;
import com.backend.domain.card.repository.CardPaymentRepository;
import com.backend.domain.card.repository.CardProductRepository;
import com.backend.domain.card.repository.UserCardRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.user.entity.User;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.entity.FailedTransaction;
import com.backend.global.ssafy.entity.PendingTransaction;
import com.backend.global.ssafy.repository.FailedTransactionRepository;
import com.backend.global.ssafy.repository.PendingTransactionRepository;
import com.backend.global.ssafy.SsafyApiClient;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CardTransactionService {

    private final UserCardRepository userCardRepository;
    private final CardPaymentRepository cardPaymentRepository;
    private final CardProductRepository cardProductRepository;
    private final AccountRepository accountRepository;
    private final AccountTransactionRepository accountTransactionRepository;
    private final FailedTransactionRepository failedTransactionRepository;
    private final PendingTransactionRepository pendingTransactionRepository;
    private final ApplicationEventPublisher applicationEventPublisher;

    @Transactional
    public void saveRegisteredCard(User user, String cardNo, String cvc, String withdrawalAccountNo, String cardName, SsafyApiClient.CardRegistrationResult result) {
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
                cvc,
                result.expiryDate(),
                withdrawalAccountNo,
                cardName,
                1
        ));
    }

    @Transactional
    public CardPayment persistApprovedPayment(UserCard userCard, Meeting meeting, SsafyApiClient.CardPaymentResult result) {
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

    @Transactional
    public void saveCancellation(String paymentUniqueNo) {
        CardPayment payment = cardPaymentRepository.findByTransactionUniqueNo(paymentUniqueNo)
                .orElseThrow(() -> new BusinessException(ErrorCode.CARD_PAYMENT_NOT_FOUND));
        payment.cancel();
        mirrorRefundTransaction(payment);
    }

    @Transactional
    public void saveFailedTransaction(String transactionType, String ssafyResponse, String requestData, String errorMessage) {
        failedTransactionRepository.save(FailedTransaction.create(transactionType, ssafyResponse, requestData, errorMessage));
    }

    @Transactional
    public void savePendingTransaction(String transactionType, String requestData) {
        pendingTransactionRepository.save(PendingTransaction.create(transactionType, requestData, "TIMEOUT"));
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
}
