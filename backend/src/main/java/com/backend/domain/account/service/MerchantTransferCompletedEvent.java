package com.backend.domain.account.service;

public record MerchantTransferCompletedEvent(
        Long meetingId,
        Long userId,
        String transactionUniqueNo,
        Long spentAmount,
        String merchantName,
        String depositAccountNo
) {
}
