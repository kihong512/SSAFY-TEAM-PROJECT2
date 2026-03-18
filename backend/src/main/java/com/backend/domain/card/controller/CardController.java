package com.backend.domain.card.controller;

import com.backend.domain.card.dto.request.PaymentRequest;
import com.backend.domain.card.dto.request.RegisterRequest;
import com.backend.domain.card.dto.response.CardItem;
import com.backend.domain.card.dto.response.PaymentResponse;
import com.backend.domain.card.service.CardService;
import com.backend.global.auth.UserPrincipal;
import com.backend.global.response.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cards")
public class CardController {

    private final CardService cardService;

    @GetMapping
    public ApiResponse<List<CardItem>> getCards(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success(cardService.getMyCards(principal.userId()));
    }

    @PostMapping
    public ApiResponse<Void> registerCard(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody RegisterRequest request
    ) {
        cardService.registerCard(principal.userId(), request);
        return ApiResponse.success(null, "카드가 성공적으로 등록되었습니다.");
    }

    @DeleteMapping("/{cardNo}")
    public ApiResponse<Void> deleteCard(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String cardNo
    ) {
        cardService.deleteCard(principal.userId(), cardNo);
        return ApiResponse.success(null, "삭제 성공");
    }

    @PostMapping("/{cardNo}/payment")
    public ApiResponse<PaymentResponse> pay(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String cardNo,
            @Valid @RequestBody PaymentRequest request
    ) {
        return ApiResponse.success(cardService.pay(principal.userId(), cardNo, request), "결제가 성공적으로 처리되었습니다.");
    }

    @PostMapping("/payments/{paymentUniqueNo}/cancel")
    public ApiResponse<Void> cancel(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String paymentUniqueNo
    ) {
        cardService.cancelPayment(principal.userId(), paymentUniqueNo);
        return ApiResponse.success(null, "결제가 성공적으로 취소되었습니다.");
    }
}
