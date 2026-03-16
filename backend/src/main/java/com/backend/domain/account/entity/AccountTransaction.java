package com.backend.domain.account.entity;

import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "account_transaction")
public class AccountTransaction extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long accountTransactionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id", nullable = false)
    private Account account;

    @Column(nullable = false, length = 50)
    private String transactionUniqueNo;

    @Column(nullable = false, length = 8)
    private String transactionDate;

    @Column(nullable = false, length = 6)
    private String transactionTime;

    @Column(nullable = false, length = 1)
    private String transactionType;

    @Column(nullable = false, length = 20)
    private String transactionTypeName;

    @Column(nullable = false, length = 100)
    private String transactionAccountNo;

    @Column(nullable = false)
    private Long transactionBalance;

    @Column(nullable = false)
    private Long transactionAfterBalance;

    @Column(length = 255)
    private String transactionSummary;

    @Column(length = 50)
    private String categoryName;

    @Column(length = 100)
    private String merchantName;

    @Builder
    private AccountTransaction(
            Account account,
            String transactionUniqueNo,
            String transactionDate,
            String transactionTime,
            String transactionType,
            String transactionTypeName,
            String transactionAccountNo,
            Long transactionBalance,
            Long transactionAfterBalance,
            String transactionSummary,
            String categoryName,
            String merchantName
    ) {
        this.account = account;
        this.transactionUniqueNo = transactionUniqueNo;
        this.transactionDate = transactionDate;
        this.transactionTime = transactionTime;
        this.transactionType = transactionType;
        this.transactionTypeName = transactionTypeName;
        this.transactionAccountNo = transactionAccountNo;
        this.transactionBalance = transactionBalance;
        this.transactionAfterBalance = transactionAfterBalance;
        this.transactionSummary = transactionSummary;
        this.categoryName = categoryName;
        this.merchantName = merchantName;
    }

    public static AccountTransaction create(
            Account account,
            String transactionUniqueNo,
            String transactionDate,
            String transactionTime,
            String transactionType,
            String transactionTypeName,
            String transactionAccountNo,
            Long transactionBalance,
            Long transactionAfterBalance,
            String transactionSummary,
            String categoryName,
            String merchantName
    ) {
        return AccountTransaction.builder()
                .account(account)
                .transactionUniqueNo(transactionUniqueNo)
                .transactionDate(transactionDate)
                .transactionTime(transactionTime)
                .transactionType(transactionType)
                .transactionTypeName(transactionTypeName)
                .transactionAccountNo(transactionAccountNo)
                .transactionBalance(transactionBalance)
                .transactionAfterBalance(transactionAfterBalance)
                .transactionSummary(transactionSummary)
                .categoryName(categoryName)
                .merchantName(merchantName)
                .build();
    }
}
