package com.backend.domain.meeting.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record CreateRequest(
        @NotBlank String title,
        String description,
        String coverImg,
        Long duesAmount,
        @Min(1) @Max(31) Integer duesDay,
        Double lateInterestRate
) {
}
