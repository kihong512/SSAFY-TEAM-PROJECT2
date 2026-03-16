package com.backend.domain.auth.dto;

import java.time.Instant;

public record MfaChallengeResponse(
        boolean challengeActive,
        String provider,
        Instant expiresAt
) {
}
