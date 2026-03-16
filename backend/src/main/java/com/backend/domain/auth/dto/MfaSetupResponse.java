package com.backend.domain.auth.dto;

import java.time.Instant;

public record MfaSetupResponse(
        String otpauthUrl,
        String manualKey,
        Instant expiresAt
) {
}
