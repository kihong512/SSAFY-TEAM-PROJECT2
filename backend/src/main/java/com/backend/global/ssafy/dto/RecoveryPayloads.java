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

    public record CardRegistrationRecoveryRequest(
            String cardNo,
            String cvc,
            String withdrawalAccountNo,
            String cardName,
            Long userId
    ) {
    }

    public record CardCancellationRecoveryRequest(
            String paymentUniqueNo
    ) {
    }

    public record AccountVerificationRecoveryRequest(
            Long accountId
    ) {
    }
}
