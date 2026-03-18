package com.backend.domain.account.dto.request;

import jakarta.validation.constraints.NotBlank;

public record VerifyConfirmRequest(
        @NotBlank String authCode,
        @NotBlank String authText
) {
}
