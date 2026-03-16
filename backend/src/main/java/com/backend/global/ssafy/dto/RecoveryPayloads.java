package com.backend.global.ssafy.dto;

import com.backend.domain.account.dto.request.TransferRequest;

public final class RecoveryPayloads {

    private RecoveryPayloads() {
    }

    public record TransferRecoveryRequest(
            Long accountId,
            TransferRequest request
    ) {
    }

    public record CardPaymentRecoveryRequest(
            String cardNo,
            Long meetingId
    ) {
    }
}
