package com.backend.domain.card.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record PaymentRequest(
        @NotNull Long amount,
        @NotBlank String merchantName,
        Long meetingId
) {
}
