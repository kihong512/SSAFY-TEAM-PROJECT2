package com.backend.domain.account.dto.response;

import com.backend.domain.account.entity.Account;

public record AccountItem(
        Long accountId,
        String bankCode,
        String bankName,
        String accountNo,
        String accountName,
        Long accountBalance,
        String accountType,
        String meetingName
) {
    public static AccountItem from(Account account) {
        return from(account, null);
    }

    public static AccountItem from(Account account, String meetingName) {
        return new AccountItem(
                account.getAccountId(),
                account.getBankCode(),
                account.getBankName(),
                account.getAccountNo(),
                account.getAccountName(),
                account.getAccountBalance(),
                account.getAccountType().name(),
                meetingName
        );
    }
}
