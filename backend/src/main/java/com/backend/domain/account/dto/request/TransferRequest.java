package com.backend.domain.account.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TransferRequest(
        @NotBlank String depositBankCode,
        @NotBlank String depositAccountNo,
        @NotNull Long transactionBalance,
        @NotBlank String withdrawalAccountNo,
        String transactionSummary,
        String merchantName,
        String categoryName
) {
}
