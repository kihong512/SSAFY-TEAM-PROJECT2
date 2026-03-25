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
        Account senderAccount = accountRepository.findById(accountId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));

        // 1. 보내는 사람(출금) 내역 저장
        if (!accountTransactionRepository.existsByAccountAndTransactionUniqueNo(senderAccount, result.transactionUniqueNo())) {
            accountTransactionRepository.save(AccountTransaction.create(
                    senderAccount,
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
        }
        senderAccount.updateBalance(result.transactionAfterBalance());

        // 2. 받는 사람(입금) 내역 저장 (우리 시스템 계좌인 경우)
        accountRepository.findByAccountNoAndStatusWithUser(request.depositAccountNo(), "ACTIVE")
                .ifPresent(depositAccount -> {
                    Long depositBalance = ssafyApiClient.fetchBalance(
                            depositAccount.getUser().getUserKey(), depositAccount.getAccountNo());

                    if (!accountTransactionRepository.existsByAccountAndTransactionUniqueNo(depositAccount, result.transactionUniqueNo())) {
                        accountTransactionRepository.save(AccountTransaction.create(
                                depositAccount,
                                result.transactionUniqueNo(),
                                result.transactionDate(),
                                result.transactionTime(),
                                "1",
                                "입금",
                                senderAccount.getAccountNo(),
                                result.transactionBalance(),
                                depositBalance,
                                result.transactionSummary(),
                                null,
                                null
                        ));
                    }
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
