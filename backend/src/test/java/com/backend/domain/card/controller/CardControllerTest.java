package com.backend.domain.card.controller;

import com.backend.domain.card.service.CardService;
import com.backend.global.auth.CsrfCookieFilter;
import com.backend.global.auth.JwtAuthenticationFilter;
import com.backend.global.auth.OriginValidationFilter;
import com.backend.global.config.FileStorageConfig;
import com.backend.global.config.SecurityConfig;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.security.TestSecurityConfig;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.Import;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.test.web.servlet.MockMvc;

import static com.backend.support.web.TestRequestBuilders.authenticatedJsonPost;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        controllers = CardController.class,
        excludeFilters = {
                @ComponentScan.Filter(type = FilterType.ASSIGNABLE_TYPE, classes = {
                        SecurityConfig.class,
                        JwtAuthenticationFilter.class,
                        CsrfCookieFilter.class,
                        OriginValidationFilter.class,
                        FileStorageConfig.class
                })
        }
)
@Import(TestSecurityConfig.class)
class CardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private CardService cardService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    void 카드결제_성공응답은_payment_unique_no와_message를_포함한다() throws Exception {
        // 준비: 결제 요청과 서비스 응답을 구성한다.
        com.backend.domain.card.dto.request.PaymentRequest request = new com.backend.domain.card.dto.request.PaymentRequest(12_000L, "테스트 상점", 100L);
        when(cardService.pay(1L, "1234123412341234", request)).thenReturn(new com.backend.domain.card.dto.response.PaymentResponse("PAY-1"));

        // 실행: 인증된 사용자가 카드 결제를 요청한다.
        mockMvc.perform(authenticatedJsonPost("/api/v1/cards/{cardNo}/payment", () -> objectMapper, request, "1234123412341234"))
                // 검증: 성공 응답과 message가 내려와야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.paymentUniqueNo").value("PAY-1"))
                .andExpect(jsonPath("$.message").value("결제가 성공적으로 처리되었습니다."));
    }

    @Test
    void 인증되지_않은_카드목록조회는_401을_반환한다() throws Exception {
        // 준비: 인증 실패만 검증한다.

        // 실행: 인증 없이 카드 목록을 조회한다.
        mockMvc.perform(get("/api/v1/cards"))
                // 검증: 공통 인증 에러가 반환되어야 한다.
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("AUTH_001"));
    }

    @Test
    void 존재하지_않는_카드로_결제하면_도메인에러를_반환한다() throws Exception {
        // 준비: 서비스가 카드 없음 예외를 던지도록 설정한다.
        com.backend.domain.card.dto.request.PaymentRequest request = new com.backend.domain.card.dto.request.PaymentRequest(12_000L, "테스트 상점", 100L);
        when(cardService.pay(1L, "1234123412341234", request)).thenThrow(new BusinessException(ErrorCode.CARD_NOT_FOUND));

        // 실행: 인증된 사용자가 결제를 요청한다.
        mockMvc.perform(authenticatedJsonPost("/api/v1/cards/{cardNo}/payment", () -> objectMapper, request, "1234123412341234"))
                // 검증: 404와 카드 도메인 에러 코드가 내려와야 한다.
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error.code").value("CARD_001"));
    }
}
