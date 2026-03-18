package com.backend.domain.fee.dto.response;

import jakarta.validation.constraints.NotNull;

public record MemberAmount(
        @NotNull Long memberId,
        @NotNull Long amount
) {
}
