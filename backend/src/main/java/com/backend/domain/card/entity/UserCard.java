package com.backend.domain.card.entity;

import com.backend.domain.user.entity.User;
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
@Table(name = "user_card")
public class UserCard extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long cardId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "card_product_id", nullable = false)
    private CardProduct cardProduct;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 16)
    private String cardNo;

    @Column(nullable = false, length = 20)
    private String cvc;

    @Column(nullable = false, length = 8)
    private String cardExpiryDate;

    @Column(nullable = false, length = 16)
    private String withdrawalAccountNo;

    @Column(length = 100)
    private String cardName;

    @Column(nullable = false)
    private Integer withdrawalDate;

    @Column(nullable = false, length = 20)
    private String status;

    @Builder
    private UserCard(
            CardProduct cardProduct,
            User user,
            String cardNo,
            String cvc,
            String cardExpiryDate,
            String withdrawalAccountNo,
            String cardName,
            Integer withdrawalDate
    ) {
        this.cardProduct = cardProduct;
        this.user = user;
        this.cardNo = cardNo;
        this.cvc = cvc;
        this.cardExpiryDate = cardExpiryDate;
        this.withdrawalAccountNo = withdrawalAccountNo;
        this.cardName = cardName;
        this.withdrawalDate = withdrawalDate;
        this.status = "ACTIVE";
    }

    public static UserCard create(
            CardProduct cardProduct,
            User user,
            String cardNo,
            String cvc,
            String cardExpiryDate,
            String withdrawalAccountNo,
            String cardName,
            Integer withdrawalDate
    ) {
        return UserCard.builder()
                .cardProduct(cardProduct)
                .user(user)
                .cardNo(cardNo)
                .cvc(cvc)
                .cardExpiryDate(cardExpiryDate)
                .withdrawalAccountNo(withdrawalAccountNo)
                .cardName(cardName)
                .withdrawalDate(withdrawalDate)
                .build();
    }

    public void updateAlias(String cardName) {
        this.cardName = cardName;
    }

    public void delete() {
        this.status = "DELETED";
    }
}
