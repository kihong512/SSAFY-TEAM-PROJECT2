package com.backend.domain.account.dto.response;

import com.backend.domain.account.entity.AccountTransaction;

public record TransactionItem(
        String transactionDate,
        String transactionTime,
        String transactionType,
        String transactionSummary,
        Long transactionBalance,
        Long transactionAfterBalance,
        String categoryName,
        String merchantName,
        String transactionUniqueNo,
        String timelineStatus
) {
    public static TransactionItem from(AccountTransaction transaction) {
        return from(transaction, null);
    }

    public static TransactionItem from(AccountTransaction transaction, String timelineStatus) {
        return new TransactionItem(
                formatDate(transaction.getTransactionDate()),
                formatTime(transaction.getTransactionTime()),
                transaction.getTransactionType(),
                transaction.getTransactionSummary(),
                transaction.getTransactionBalance(),
                transaction.getTransactionAfterBalance(),
                transaction.getCategoryName(),
                transaction.getMerchantName(),
                transaction.getTransactionUniqueNo(),
                timelineStatus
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
