package com.backend.domain.account.service;

import com.backend.domain.account.dto.request.TransferRequest;
import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.entity.FailedTransaction;
import com.backend.global.ssafy.entity.PendingTransaction;
import com.backend.global.ssafy.repository.FailedTransactionRepository;
import com.backend.global.ssafy.repository.PendingTransactionRepository;
import com.backend.global.ssafy.SsafyApiClient;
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

    @Transactional
    public void saveTransferResult(Long accountId, TransferRequest request, SsafyApiClient.TransferResult result) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
        if (accountTransactionRepository.existsByTransactionUniqueNo(result.transactionUniqueNo())) {
            account.updateBalance(result.transactionAfterBalance());
            return;
        }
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
                result.transactionSummary(),
                null,
                null
        ));
        account.updateBalance(result.transactionAfterBalance());

        // 수신 계좌가 우리 시스템에 존재하면 SSAFY에서 실제 잔액을 조회하여 반영
        accountRepository.findByAccountNoAndStatusWithUser(request.depositAccountNo(), "ACTIVE")
                .ifPresent(depositAccount -> {
                    Long depositBalance = ssafyApiClient.fetchBalance(
                            depositAccount.getUser().getUserKey(), depositAccount.getAccountNo());
                    depositAccount.updateBalance(depositBalance);
                });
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
