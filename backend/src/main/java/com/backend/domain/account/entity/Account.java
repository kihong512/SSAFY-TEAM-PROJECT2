package com.backend.domain.account.entity;

import com.backend.domain.user.entity.User;
import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Account extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long accountId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, unique = true, length = 50)
    private String accountNo; // 계좌번호

    @Column(nullable = false, length = 3)
    private String bankCode;

    @Column(nullable = false, length = 20)
    private String bankName;

    @Column(nullable = false, length = 100)
    private String accountName;

    @Column(nullable = false)
    private Long accountBalance; // 로컬 캐시 잔액

    @Column(nullable = false)
    private Long dailyTransferLimit;

    @Column(nullable = false)
    private Long oneTimeTransferLimit;

    private String accountExpiryDate; // YYYYMMDD
    private String lastTransactionDate; // YYYYMMDD

    @Column(nullable = false, length = 3)
    private String currency;

    @Column(nullable = false, length = 20)
    private String status; // ACTIVE, DELETED

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AccountType accountType;

    @Column(nullable = false)
    private boolean isVerified = false;

    @Builder
    private Account(
            User user,
            String bankCode,
            String bankName,
            String accountNo,
            String accountName,
            Long accountBalance,
            Long dailyTransferLimit,
            Long oneTimeTransferLimit,
            String accountExpiryDate,
            String currency,
            AccountType accountType
    ) {
        this.user = user;
        this.bankCode = bankCode;
        this.bankName = bankName;
        this.accountNo = accountNo;
        this.accountName = accountName;
        this.accountBalance = accountBalance != null ? accountBalance : 0L;
        this.dailyTransferLimit = dailyTransferLimit != null ? dailyTransferLimit : 1_000_000L;
        this.oneTimeTransferLimit = oneTimeTransferLimit != null ? oneTimeTransferLimit : 1_000_000L;
        this.accountExpiryDate = accountExpiryDate;
        this.currency = currency != null ? currency : "KRW";
        this.status = "ACTIVE";
        this.accountType = accountType != null ? accountType : AccountType.PERSONAL;
    }

    public static Account create(User user, String accountNo, String bankCode, String bankName, String accountName, Long accountBalance, Long dailyTransferLimit, Long oneTimeTransferLimit, String accountExpiryDate, AccountType accountType) {
        return Account.builder()
                .user(user)
                .bankCode(bankCode)
                .bankName(bankName)
                .accountNo(accountNo)
                .accountName(accountName)
                .accountBalance(accountBalance)
                .dailyTransferLimit(dailyTransferLimit)
                .oneTimeTransferLimit(oneTimeTransferLimit)
                .accountExpiryDate(accountExpiryDate)
                .accountType(accountType)
                .build();
    }


    public void updateBalance(Long balance) {
        this.accountBalance = balance;
        this.lastTransactionDate = LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd"));
    }

    public void delete() {
        this.status = "DELETED";
    }
}
