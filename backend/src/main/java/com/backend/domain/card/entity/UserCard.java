package com.backend.domain.card.entity;

import com.backend.domain.user.entity.User;
import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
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
    private String cardExpiryDate; // YYYYMMDD

    @Column(nullable = false, length = 16)
    private String withdrawalAccountNo;

    @Column(nullable = false, unique = true, length = 50)
    private String cardUniqueNo; // SSAFY에서 부여한 고유 번호

    @Column(length = 100)
    private String cardName; // 사용자가 지정한 카드 별칭 (ERD: card_name)

    @Builder
    public UserCard(CardProduct cardProduct, User user, String cardNo, String cvc, String cardExpiryDate, String withdrawalAccountNo, String cardUniqueNo, String cardName) {
        this.cardProduct = cardProduct;
        this.user = user;
        this.cardNo = cardNo;
        this.cvc = cvc;
        this.cardExpiryDate = cardExpiryDate;
        this.withdrawalAccountNo = withdrawalAccountNo;
        this.cardUniqueNo = cardUniqueNo;
        this.cardName = cardName;
    }


    public void updateAlias(String cardName) {
        this.cardName = cardName;
    }
}
