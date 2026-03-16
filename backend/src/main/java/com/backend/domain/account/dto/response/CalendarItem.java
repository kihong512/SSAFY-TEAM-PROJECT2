package com.backend.domain.account.dto.response;

public record CalendarItem(
        String date,
        Long depositAmount,
        Long withdrawalAmount
) {
}
