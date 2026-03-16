package com.backend.domain.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record MfaDecisionRequest(
        @NotBlank(message = "decision is required.")
        String decision
) {
}
