package com.backend.domain.account.dto;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public final class AccountDto {

    private AccountDto() {
    }

    public record VerifyConfirmRequest(
            @NotBlank String authCode,
            @NotBlank String authText
    ) {
    }

    public record TransferRequest(
            @NotBlank String depositBankCode,
            @NotBlank String depositAccountNo,
            @NotNull Long transactionBalance,
            @NotBlank String withdrawalAccountNo
    ) {
    }

    public record AccountItem(
            Long accountId,
            String bankCode,
            String bankName,
            String accountNo,
            String accountName,
            Long accountBalance
    ) {
        public static AccountItem from(Account account) {
            return new AccountItem(
                    account.getAccountId(),
                    account.getBankCode(),
                    account.getBankName(),
                    account.getAccountNo(),
                    account.getAccountName(),
                    account.getAccountBalance()
            );
        }
    }

    public record TransactionItem(
            String transactionDate,
            String transactionTime,
            String transactionType,
            String transactionSummary,
            Long transactionBalance,
            Long transactionAfterBalance,
            String categoryName,
            String merchantName
    ) {
        public static TransactionItem from(AccountTransaction transaction) {
            return new TransactionItem(
                    formatDate(transaction.getTransactionDate()),
                    formatTime(transaction.getTransactionTime()),
                    transaction.getTransactionType(),
                    transaction.getTransactionSummary(),
                    transaction.getTransactionBalance(),
                    transaction.getTransactionAfterBalance(),
                    transaction.getCategoryName(),
                    transaction.getMerchantName()
            );
        }

        private static String formatDate(String date) {
            if (date == null || date.length() != 8) {
                return date;
            }
            return date.substring(0, 4) + "-" + date.substring(4, 6) + "-" + date.substring(6, 8);
        }

        private static String formatTime(String time) {
            if (time == null || time.length() != 6) {
                return time;
            }
            return time.substring(0, 2) + ":" + time.substring(2, 4) + ":" + time.substring(4, 6);
        }
    }

    public record CalendarItem(
            String date,
            Long depositAmount,
            Long withdrawalAmount
    ) {
    }

    public record AccountListResponse(List<AccountItem> accounts) {
    }
}
