package com.backend.domain.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record MfaVerifyRequest(
        @NotBlank(message = "code is required.")
        String code,
        @NotBlank(message = "method is required.")
        String method,
        boolean rememberDevice
) {
}
