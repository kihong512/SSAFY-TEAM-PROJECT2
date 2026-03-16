package com.backend.global.ssafy.dto;

import com.backend.domain.account.dto.AccountDto;

public final class RecoveryPayloads {

    private RecoveryPayloads() {
    }

    public record TransferRecoveryRequest(
            Long accountId,
            AccountDto.TransferRequest request
    ) {
    }

    public record CardPaymentRecoveryRequest(
            String cardNo,
            Long meetingId
    ) {
    }
}
