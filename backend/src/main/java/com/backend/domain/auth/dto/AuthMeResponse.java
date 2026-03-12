package com.backend.domain.auth.dto;

import com.backend.domain.user.entity.MfaEnrollmentStatus;

public record AuthMeResponse(
        Long userId,
        String name,
        String email,
        String provider,
        String profileImg,
        boolean mfaEnabled,
        boolean mfaEnrollmentRequired,
        MfaEnrollmentStatus enrollmentStatus
) {
}
