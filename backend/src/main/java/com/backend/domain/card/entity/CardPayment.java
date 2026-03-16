package com.backend.domain.card.entity;

import com.backend.domain.account.entity.Account;
import com.backend.domain.meeting.entity.Meeting;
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
@Table(name = "card_payment")
public class CardPayment extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long cardPaymentId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "card_id", nullable = false)
    private UserCard userCard;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id")
    private Account account;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_id")
    private Meeting meeting;

    @Column(nullable = false, length = 50)
    private String transactionUniqueNo;

    @Column(nullable = false, length = 8)
    private String transactionDate;

    @Column(nullable = false, length = 6)
    private String transactionTime;

    @Column(nullable = false)
    private Long paymentBalance;

    @Column(nullable = false, length = 50)
    private String merchantId;

    @Column(nullable = false, length = 100)
    private String merchantName;

    @Column(nullable = false, length = 50)
    private String categoryId;

    @Column(nullable = false, length = 20)
    private String categoryName;

    @Column(nullable = false, length = 20)
    private String status;

    @Builder
    private CardPayment(
            UserCard userCard,
            Account account,
            Meeting meeting,
            String transactionUniqueNo,
            String transactionDate,
            String transactionTime,
            Long paymentBalance,
            String merchantId,
            String merchantName,
            String categoryId,
            String categoryName
    ) {
        this.userCard = userCard;
        this.account = account;
        this.meeting = meeting;
        this.transactionUniqueNo = transactionUniqueNo;
        this.transactionDate = transactionDate;
        this.transactionTime = transactionTime;
        this.paymentBalance = paymentBalance;
        this.merchantId = merchantId;
        this.merchantName = merchantName;
        this.categoryId = categoryId;
        this.categoryName = categoryName;
        this.status = "APPROVED";
    }

    public static CardPayment create(
            UserCard userCard,
            Account account,
            Meeting meeting,
            String transactionUniqueNo,
            String transactionDate,
            String transactionTime,
            Long paymentBalance,
            String merchantId,
            String merchantName,
            String categoryId,
            String categoryName
    ) {
        return CardPayment.builder()
                .userCard(userCard)
                .account(account)
                .meeting(meeting)
                .transactionUniqueNo(transactionUniqueNo)
                .transactionDate(transactionDate)
                .transactionTime(transactionTime)
                .paymentBalance(paymentBalance)
                .merchantId(merchantId)
                .merchantName(merchantName)
                .categoryId(categoryId)
                .categoryName(categoryName)
                .build();
    }

    public void cancel() {
        this.status = "CANCELED";
    }
}
