package com.backend.domain.card.dto.response;

import com.backend.domain.card.entity.CardPayment;

public record PaymentResponse(String paymentUniqueNo) {
    public static PaymentResponse from(CardPayment payment) {
        return new PaymentResponse(payment.getTransactionUniqueNo());
    }
}
