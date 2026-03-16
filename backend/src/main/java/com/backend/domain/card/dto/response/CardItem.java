package com.backend.domain.card.dto.response;

import com.backend.domain.card.entity.UserCard;

public record CardItem(
        String cardNo,
        String cardName,
        String issuerName,
        String expiryDate
) {
    public static CardItem from(UserCard card) {
        String masked = card.getCardNo().length() >= 4
                ? card.getCardNo().substring(0, 4) + "-****-****-****"
                : card.getCardNo();
        String expiry = card.getCardExpiryDate().length() >= 6
                ? card.getCardExpiryDate().substring(0, 4) + "-" + card.getCardExpiryDate().substring(4, 6)
                : card.getCardExpiryDate();
        return new CardItem(masked, card.getCardName(), card.getCardProduct().getCardIssuerName(), expiry);
    }
}
