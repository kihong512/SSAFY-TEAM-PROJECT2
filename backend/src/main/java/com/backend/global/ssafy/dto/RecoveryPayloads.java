package com.backend.global.ssafy.dto;


public final class RecoveryPayloads {

    private RecoveryPayloads() {
    }

    public record TransferRecoveryRequest(
            Long accountId,
            com.backend.domain.account.dto.request.TransferRequest request
    ) {
    }

    public record CardPaymentRecoveryRequest(
            String cardNo,
            Long meetingId
    ) {
    }
}
