package com.backend.domain.auth.dto;

import com.backend.domain.user.entity.MfaEnrollmentStatus;

public record MfaStatusResponse(
        boolean enabled,
        MfaEnrollmentStatus enrollmentStatus,
        long backupCodesRemaining,
        boolean trustedDeviceSupported
) {
}
