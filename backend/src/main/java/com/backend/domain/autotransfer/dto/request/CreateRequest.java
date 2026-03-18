package com.backend.domain.autotransfer.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CreateRequest(
        Long meetingId,
        String depositBankCode,
        String depositAccountNo,
        @NotNull Long amount,
        @NotNull @Min(1) @Max(31) Integer transferDay
) {
}
