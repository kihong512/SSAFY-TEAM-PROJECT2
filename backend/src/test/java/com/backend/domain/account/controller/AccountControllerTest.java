package com.backend.domain.account.controller;

import com.backend.domain.account.service.AccountService;
import com.backend.global.auth.CsrfCookieFilter;
import com.backend.global.auth.JwtAuthenticationFilter;
import com.backend.global.auth.OriginValidationFilter;
import com.backend.global.config.FileStorageConfig;
import com.backend.global.config.SecurityConfig;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        controllers = AccountController.class,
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
class AccountControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AccountService accountService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    void 이체_성공응답은_message를_포함한다() throws Exception {
        // 준비: 이체 요청 DTO를 만든다.
        com.backend.domain.account.dto.request.TransferRequest request = new com.backend.domain.account.dto.request.TransferRequest("088", "9988776655443322", 50_000L, "1111222233334444");

        // 실행: 인증된 사용자가 이체를 요청한다.
        mockMvc.perform(authenticatedJsonPost("/api/v1/accounts/{accountId}/transfer", () -> objectMapper, request, 10L))
                // 검증: 성공 응답과 message가 내려와야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("이체가 완료되었습니다."));
    }

    @Test
    void 인증되지_않은_내계좌조회는_401을_반환한다() throws Exception {
        // 준비: 인증 실패만 검증한다.

        // 실행: 인증 없이 내 계좌 목록을 조회한다.
        mockMvc.perform(get("/api/v1/accounts/me"))
                // 검증: 공통 인증 에러가 반환되어야 한다.
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("AUTH_001"));
    }

    @Test
    void 계좌인증_확인요청이_비어있으면_INVALID_INPUT을_반환한다() throws Exception {
        // 준비: 필수값이 비어 있는 인증 확인 요청을 만든다.
        com.backend.domain.account.dto.request.VerifyConfirmRequest request = new com.backend.domain.account.dto.request.VerifyConfirmRequest("", "");

        // 실행: 검증 실패가 나도록 요청을 보낸다.
        mockMvc.perform(authenticatedJsonPost("/api/v1/accounts/{accountId}/verify/confirm", () -> objectMapper, request, 10L))
                // 검증: 400과 공통 입력 에러 코드가 내려와야 한다.
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("COMMON_001"));
    }
}
