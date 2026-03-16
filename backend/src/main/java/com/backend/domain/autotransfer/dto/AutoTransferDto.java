package com.backend.domain.autotransfer.dto;

import com.backend.domain.autotransfer.entity.AutoTransfer;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public final class AutoTransferDto {

    private AutoTransferDto() {
    }

    public record CreateRequest(
            Long meetingId,
            String depositBankCode,
            String depositAccountNo,
            @NotNull Long amount,
            @NotNull @Min(1) @Max(31) Integer transferDay
    ) {
    }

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

    public record CreateResponse(Long autoTransferId) {
    }
}
