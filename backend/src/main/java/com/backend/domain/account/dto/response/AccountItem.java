package com.backend.domain.account.dto.response;

import com.backend.domain.account.entity.Account;

public record AccountItem(
        Long accountId,
        String bankCode,
        String bankName,
        String accountNo,
        String accountName,
        Long accountBalance,
        String accountType
) {
    public static AccountItem from(Account account) {
        return new AccountItem(
                account.getAccountId(),
                account.getBankCode(),
                account.getBankName(),
                account.getAccountNo(),
                account.getAccountName(),
                account.getAccountBalance(),
                account.getAccountType().name()
        );
    }
}
