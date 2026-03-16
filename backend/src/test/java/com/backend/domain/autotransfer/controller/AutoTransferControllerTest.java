package com.backend.domain.autotransfer.controller;

import com.backend.domain.autotransfer.service.AutoTransferService;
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

import java.util.List;

import static com.backend.support.web.TestRequestBuilders.authenticatedDelete;
import static com.backend.support.web.TestRequestBuilders.authenticatedGet;
import static com.backend.support.web.TestRequestBuilders.authenticatedJsonPost;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        controllers = AutoTransferController.class,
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
class AutoTransferControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AutoTransferService autoTransferService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    void 자동이체_생성은_success_data_message를_반환한다() throws Exception {
        // 준비: 생성 요청과 서비스 응답을 구성한다.
        com.backend.domain.autotransfer.dto.request.CreateRequest request = new com.backend.domain.autotransfer.dto.request.CreateRequest(100L, null, null, 50_000L, 25);
        when(autoTransferService.create(1L, request)).thenReturn(new com.backend.domain.autotransfer.dto.response.CreateResponse(300L));

        // 실행: 인증된 사용자가 모임 기반 자동이체 생성을 요청한다.
        mockMvc.perform(authenticatedJsonPost("/api/v1/auto-transfers", () -> objectMapper, request))
                // 검증: 생성 결과와 공통 message가 함께 반환되어야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.autoTransferId").value(300L))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void 자동이체_목록조회는_등록된_설정을_반환한다() throws Exception {
        // 준비: 목록 응답에 자동이체 핵심 필드를 담는다.
        com.backend.domain.autotransfer.dto.response.AutoTransferItem item = new com.backend.domain.autotransfer.dto.response.AutoTransferItem(
                300L,
                "봄소풍",
                "9988776655443322",
                "신한은행",
                "1111222233334444",
                50_000L,
                25,
                "2026-03-25",
                "ACTIVE"
        );
        when(autoTransferService.getMyAutoTransfers(1L)).thenReturn(List.of(item));

        // 실행: 인증된 사용자가 자동이체 목록을 조회한다.
        mockMvc.perform(authenticatedGet("/api/v1/auto-transfers"))
                // 검증: 응답에 다음 이체일과 상태가 포함되어야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].autoTransferId").value(300L))
                .andExpect(jsonPath("$.data[0].nextTransferDate").value("2026-03-25"))
                .andExpect(jsonPath("$.data[0].status").value("ACTIVE"));
    }

    @Test
    void 인증되지_않은_자동이체_조회는_401을_반환한다() throws Exception {
        // 준비: 인증 실패만 확인하므로 서비스 동작은 필요하지 않다.

        // 실행: 인증 정보 없이 자동이체 목록을 조회한다.
        mockMvc.perform(get("/api/v1/auto-transfers"))
                // 검증: 보안 계층에서 401 공통 에러를 반환해야 한다.
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("AUTH_001"));
    }

    @Test
    void 잘못된_자동이체_생성요청은_INVALID_INPUT을_반환한다() throws Exception {
        // 준비: 금액이 비어 있는 잘못된 생성 요청을 만든다.
        com.backend.domain.autotransfer.dto.request.CreateRequest request = new com.backend.domain.autotransfer.dto.request.CreateRequest(null, "088", "9988776655443322", null, 25);

        // 실행: Bean Validation 실패가 나도록 요청을 전송한다.
        mockMvc.perform(authenticatedJsonPost("/api/v1/auto-transfers", () -> objectMapper, request))
                // 검증: 400과 공통 입력 에러 코드가 반환되어야 한다.
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("COMMON_001"));
    }

    @Test
    void 존재하지_않는_자동이체를_해지하면_404를_반환한다() throws Exception {
        // 준비: 해지 요청 시 자동이체 없음 예외가 발생하도록 서비스 동작을 설정한다.
        doThrow(new BusinessException(ErrorCode.AUTO_TRANSFER_NOT_FOUND))
                .when(autoTransferService)
                .cancel(1L, 300L);

        // 실행: 존재하지 않는 자동이체 해지를 요청한다.
        mockMvc.perform(authenticatedDelete("/api/v1/auto-transfers/{autoTransferId}", 300L))
                // 검증: 자동이체 전용 404 에러가 내려와야 한다.
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error.code").value("AUTO_001"));
    }
}
