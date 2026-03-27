package com.backend.domain.account.service;

import com.backend.domain.account.dto.request.TransferRequest;
import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.domain.account.support.MerchantTransferPresetResolver;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.global.ssafy.entity.FailedTransaction;
import com.backend.global.ssafy.entity.PendingTransaction;
import com.backend.global.ssafy.repository.FailedTransactionRepository;
import com.backend.global.ssafy.repository.PendingTransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AccountTransactionService {

    private final AccountRepository accountRepository;
    private final AccountTransactionRepository accountTransactionRepository;
    private final FailedTransactionRepository failedTransactionRepository;
    private final PendingTransactionRepository pendingTransactionRepository;
    private final SsafyApiClient ssafyApiClient;

    /**
     * @return 수신 계좌 소유자의 userId (우리 시스템에 없으면 null)
     */
    @Transactional
    public Long saveTransferResult(Long accountId, TransferRequest request, SsafyApiClient.TransferResult result, String senderName) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
        if (accountTransactionRepository.existsByAccountAndTransactionUniqueNo(account, result.transactionUniqueNo())) {
            account.updateBalance(result.transactionAfterBalance());
            return null;
        }

        var depositOpt = accountRepository.findByAccountNoAndStatusWithUser(request.depositAccountNo(), "ACTIVE");
        String receiverName = depositOpt.map(target -> target.getUser().getName()).orElse("외부 계좌");
        String merchantDisplayName = MerchantTransferPresetResolver.resolveTitle(
                request.depositAccountNo(),
                request.merchantName()
        );
        String withdrawalSummary = request.transactionSummary() != null && !request.transactionSummary().isBlank()
                ? request.transactionSummary()
                : receiverName + "에게 송금";

        accountTransactionRepository.save(AccountTransaction.create(
                account,
                result.transactionUniqueNo(),
                result.transactionDate(),
                result.transactionTime(),
                "2",
                "출금",
                request.depositAccountNo(),
                result.transactionBalance(),
                result.transactionAfterBalance(),
                withdrawalSummary,
                request.categoryName(),
                merchantDisplayName
        ));
        account.updateBalance(result.transactionAfterBalance());

        Long depositUserId = null;
        if (depositOpt.isPresent()) {
            Account depositAccount = depositOpt.get();
            Long depositBalance = ssafyApiClient.fetchBalance(
                    depositAccount.getUser().getUserKey(),
                    depositAccount.getAccountNo()
            );
            depositAccount.updateBalance(depositBalance);

            accountTransactionRepository.save(AccountTransaction.create(
                    depositAccount,
                    result.transactionUniqueNo() + "_IN",
                    result.transactionDate(),
                    result.transactionTime(),
                    "1",
                    "입금",
                    account.getAccountNo(),
                    result.transactionBalance(),
                    depositBalance,
                    senderName + "에게서 입금",
                    null,
                    null
            ));
            depositUserId = depositAccount.getUser().getUserId();
        }

        return depositUserId;
    }

    @Transactional
    public void saveFailedTransaction(String transactionType, String ssafyResponse, String requestData, String errorMessage) {
        failedTransactionRepository.save(FailedTransaction.create(transactionType, ssafyResponse, requestData, errorMessage));
    }

    @Transactional
    public void savePendingTransaction(String transactionType, String requestData) {
        pendingTransactionRepository.save(PendingTransaction.create(transactionType, requestData, "TIMEOUT"));
    }

    @Transactional
    public void updateAccountBalance(Long accountId, Long balance) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
        account.updateBalance(balance);
    }

    public Account getAccount(Long accountId) {
        return accountRepository.findById(accountId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
    }
}
