package com.backend.domain.account.controller;

import com.backend.domain.account.dto.request.TransferRequest;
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
    void 이체_성공_응답은_message를_포함한다() throws Exception {
        TransferRequest request = new TransferRequest(
                "088",
                "9988776655443322",
                50_000L,
                "1111222233334444",
                null,
                null,
                null
        );

        mockMvc.perform(authenticatedJsonPost("/api/v1/accounts/{accountId}/transfer", () -> objectMapper, request, 10L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("이체가 완료되었습니다."));
    }

    @Test
    void 인증하지_않은_사용자에게는_401을_반환한다() throws Exception {
        mockMvc.perform(get("/api/v1/accounts/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("AUTH_001"));
    }
}
