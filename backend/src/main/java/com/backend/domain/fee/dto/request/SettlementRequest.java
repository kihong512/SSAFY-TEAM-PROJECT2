package com.backend.domain.fee.dto.request;

import com.backend.domain.fee.dto.response.MemberAmount;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

public record SettlementRequest(
        @NotNull Long totalAmount,
        @NotBlank String description,
        @NotBlank String type,
        @NotEmpty List<Long> targetMemberIds,
        List<MemberAmount> memberAmounts,
        List<Long> rescueMemberIds,
        @NotNull LocalDate dueDate
) {
}
