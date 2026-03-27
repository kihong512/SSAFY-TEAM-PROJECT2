package com.backend.domain.fee.controller;

import com.backend.domain.fee.dto.request.SettlementRequest;
import com.backend.domain.fee.dto.response.MemberAmount;
import com.backend.domain.fee.dto.response.SettlementResponse;
import com.backend.domain.fee.service.FeeService;
import com.backend.global.auth.CsrfCookieFilter;
import com.backend.global.auth.JwtAuthenticationFilter;
import com.backend.global.auth.OriginValidationFilter;
import com.backend.global.config.FileStorageConfig;
import com.backend.global.config.SecurityConfig;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.security.TestSecurityConfig;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.Import;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.test.web.servlet.MockMvc;

import static com.backend.support.web.TestRequestBuilders.authenticatedJsonPatch;
import static com.backend.support.web.TestRequestBuilders.authenticatedJsonPost;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        controllers = FeeController.class,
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
class FeeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private FeeService feeService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    void 정산생성_성공응답은_생성된_fee_event_id를_반환한다() throws Exception {
        // 준비: 유효한 정산 생성 요청과 서비스 응답을 준비한다.
        SettlementRequest request = new SettlementRequest(20_000L, "저녁 정산", "EQUAL", List.of(2L, 3L), null, null, LocalDate.of(2026, 3, 31));
        when(feeService.createSettlement(1L, 100L, request)).thenReturn(new SettlementResponse(300L, List.of(new MemberAmount(2L, 10_000L))));

        // 실행: 인증된 사용자가 정산 생성을 요청한다.
        mockMvc.perform(authenticatedJsonPost("/api/v1/meetings/{meetingId}/settlements", () -> objectMapper, request, 100L))
                // 검증: 생성된 이벤트 ID와 message가 반환되어야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feeEventId").value(300L))
                .andExpect(jsonPath("$.message").value("정산 요청이 생성되었습니다."));
    }

    @Test
    void 정산생성_요청값이_비어있으면_INVALID_INPUT을_반환한다() throws Exception {
        // 준비: 필수값을 비운 정산 생성 요청을 만든다.
        SettlementRequest request = new SettlementRequest(null, "", "", List.of(), null, null, null);

        // 실행: 검증 실패 요청을 전송한다.
        mockMvc.perform(authenticatedJsonPost("/api/v1/meetings/{meetingId}/settlements", () -> objectMapper, request, 100L))
                // 검증: 입력 검증 실패가 공통 포맷으로 내려와야 한다.
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("COMMON_001"));
    }

    @Test
    void 모임장_권한이_없으면_정산완료가_403을_반환한다() throws Exception {
        // 준비: 서비스가 모임장 권한 부족 예외를 던지도록 설정한다.
        doThrow(new BusinessException(ErrorCode.NOT_MEETING_OWNER)).when(feeService).completeEvent(1L, 100L, 300L);

        // 실행: 인증된 사용자가 정산 완료를 호출한다.
        mockMvc.perform(authenticatedJsonPatch("/api/v1/meetings/{meetingId}/settlements/{feeEventId}/complete", () -> objectMapper, null, 100L, 300L))
                // 검증: 403과 모임 권한 에러가 내려와야 한다.
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("MEETING_002"));
    }
}
