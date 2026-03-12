package com.backend.domain.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record MfaCodeRequest(
        @NotBlank
        @Pattern(regexp = "\\d{6}", message = "code must be a 6-digit OTP.")
        String code
) {
}
