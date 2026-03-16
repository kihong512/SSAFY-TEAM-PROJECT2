package com.backend.domain.dashboard.dto.response;

public record ExpenseItem(
        String date,
        String categoryName,
        String merchantName,
        Long amount
) {
}
