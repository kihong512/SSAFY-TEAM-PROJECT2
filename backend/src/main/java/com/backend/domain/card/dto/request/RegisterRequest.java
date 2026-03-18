package com.backend.domain.card.dto.request;

import jakarta.validation.constraints.NotBlank;

public record RegisterRequest(
        @NotBlank String cardNo,
        @NotBlank String cvc,
        @NotBlank String withdrawalAccountNo,
        @NotBlank String cardName
) {
}
