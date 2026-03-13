package com.backend.domain.account.entity;

import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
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
    private String transactionUniqueNo; // SSAFY 거래 고유 번호

    @Column(nullable = false, length = 8)
    private String transactionDate; // YYYYMMDD

    @Column(nullable = false, length = 6)
    private String transactionTime; // HHMMSS

    @Column(nullable = false, length = 1)
    private String transactionType; // 1:입금, 2:출금

    @Column(nullable = false, length = 20)
    private String transactionTypeName;

    @Column(nullable = false, length = 100)
    private String transactionAccountNo; // 상대 계좌 번호

    @Column(nullable = false)
    private Long transactionBalance; // 거래 금액

    @Column(nullable = false)
    private Long transactionAfterBalance; // 거래 후 잔액

    @Column(length = 255)
    private String transactionSummary; // 거래요약

    @Builder
    private AccountTransaction(Account account, String transactionUniqueNo, String transactionDate, String transactionTime, String transactionType, String transactionTypeName, String transactionAccountNo, Long transactionBalance, Long transactionAfterBalance, String transactionSummary) {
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
    }

    public static AccountTransaction create(Account account, String transactionUniqueNo, String transactionDate, String transactionTime, String transactionType, String transactionTypeName, String transactionAccountNo, Long transactionBalance, Long transactionAfterBalance, String transactionSummary) {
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
                .build();
    }
}
