package com.backend.domain.card.dto;

import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.card.entity.UserCard;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public final class CardDto {

    private CardDto() {
    }

    public record RegisterRequest(
            @NotBlank String cardNo,
            @NotBlank String cvc,
            @NotBlank String withdrawalAccountNo,
            @NotBlank String cardName
    ) {
    }

    public record PaymentRequest(
            @NotNull Long amount,
            @NotBlank String merchantName,
            Long meetingId
    ) {
    }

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

    public record PaymentResponse(String paymentUniqueNo) {
        public static PaymentResponse from(CardPayment payment) {
            return new PaymentResponse(payment.getTransactionUniqueNo());
        }
    }
}
