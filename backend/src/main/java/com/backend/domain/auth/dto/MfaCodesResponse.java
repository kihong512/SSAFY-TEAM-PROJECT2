package com.backend.domain.auth.dto;

import java.util.List;

public record MfaCodesResponse(
        List<String> recoveryCodes
) {
}
