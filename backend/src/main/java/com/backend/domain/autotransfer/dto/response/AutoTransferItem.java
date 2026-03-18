package com.backend.domain.autotransfer.dto.response;

import com.backend.domain.autotransfer.entity.AutoTransfer;

import java.time.LocalDate;

public record AutoTransferItem(
        Long autoTransferId,
        String meetingName,
        String depositAccount,
        String depositBankName,
        String withdrawalAccount,
        Long amount,
        Integer transferDay,
        String nextTransferDate,
        String status
) {
    public static AutoTransferItem from(AutoTransfer autoTransfer, LocalDate nextTransferDate) {
        return new AutoTransferItem(
                autoTransfer.getAutoTransferId(),
                autoTransfer.getMeeting() != null ? autoTransfer.getMeeting().getTitle() : null,
                autoTransfer.getDepositAccountNo(),
                autoTransfer.getDepositBankName(),
                autoTransfer.getWithdrawalAccountNo(),
                autoTransfer.getAmount(),
                autoTransfer.getTransferDay(),
                nextTransferDate.toString(),
                autoTransfer.getStatus()
        );
    }
}
