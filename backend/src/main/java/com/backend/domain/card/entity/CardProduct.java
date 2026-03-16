package com.backend.domain.card.entity;

import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "card_product")
public class CardProduct extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long cardProductId;

    @Column(nullable = false, unique = true, length = 50)
    private String cardProductCode; // SSAFY 카드 상품 코드

    @Column(nullable = false, length = 3)
    private String cardIssuerCode;

    @Column(nullable = false, length = 50)
    private String cardIssuerName;

    @Column(nullable = false, length = 100)
    private String cardName;

    @Column(length = 255)
    private String cardDescription;

    @Column(nullable = false)
    private Long baselinePerformance; // 기준 실적

    @Column(nullable = false)
    private Long maxBenefitLimit; // 최대 혜택 한도


    @Builder
    private CardProduct(String cardProductCode, String cardIssuerCode, String cardIssuerName, String cardName, String cardDescription, Long baselinePerformance, Long maxBenefitLimit) {
        this.cardProductCode = cardProductCode;
        this.cardIssuerCode = cardIssuerCode;
        this.cardIssuerName = cardIssuerName;
        this.cardName = cardName;
        this.cardDescription = cardDescription;
        this.baselinePerformance = baselinePerformance;
        this.maxBenefitLimit = maxBenefitLimit;
    }

    public static CardProduct create(String cardProductCode, String cardIssuerCode, String cardIssuerName, String cardName, String cardDescription, Long baselinePerformance, Long maxBenefitLimit) {
        return CardProduct.builder()
                .cardProductCode(cardProductCode)
                .cardIssuerCode(cardIssuerCode)
                .cardIssuerName(cardIssuerName)
                .cardName(cardName)
                .cardDescription(cardDescription)
                .baselinePerformance(baselinePerformance)
                .maxBenefitLimit(maxBenefitLimit)
                .build();
    }
}
