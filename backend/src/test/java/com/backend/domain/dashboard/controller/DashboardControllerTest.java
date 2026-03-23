package com.backend.domain.dashboard.controller;

import com.backend.domain.dashboard.dto.response.DashboardResponse;
import com.backend.domain.dashboard.dto.response.ExpenseItem;
import com.backend.domain.dashboard.dto.response.FeeMemberItem;
import com.backend.domain.dashboard.dto.response.FeeStatus;
import com.backend.domain.dashboard.dto.response.MeetingSummary;
import com.backend.domain.dashboard.dto.response.TimelineItem;
import com.backend.domain.dashboard.service.DashboardService;
import com.backend.global.auth.CsrfCookieFilter;
import com.backend.global.auth.JwtAuthenticationFilter;
import com.backend.global.auth.OriginValidationFilter;
import com.backend.global.config.FileStorageConfig;
import com.backend.global.config.SecurityConfig;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.security.TestSecurityConfig;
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

import static com.backend.support.web.TestRequestBuilders.authenticatedGet;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        controllers = DashboardController.class,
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
class DashboardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private DashboardService dashboardService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    void 대시보드_조회는_집계데이터를_반환한다() throws Exception {
        // 준비: 모임 요약, 최근 소비, 최근 타임라인, 회비 현황을 포함한 응답을 구성한다.
        DashboardResponse response = new DashboardResponse(
                new MeetingSummary("봄소풍", 320_000L, "MONTHLY", 30_000L, "123-456-789"),
                List.of(new ExpenseItem("2026-03-16", "식비", "브런치카페", 18_000L)),
                List.of(new TimelineItem(200L, "봄 소풍 기록", "2026-03-16T09:30:00", "/images/1.jpg")),
                new FeeStatus(
                        "봄소풍",
                        4,
                        3,
                        List.of(new FeeMemberItem(1L, "김싸피", "/profiles/1.png", "PAID"))
                )
        );
        when(dashboardService.getDashboard(1L, 100L, 3)).thenReturn(response);

        // 실행: 인증된 사용자가 멤버 표시 수를 지정해 대시보드를 조회한다.
        mockMvc.perform(authenticatedGet("/api/v1/meetings/{meetingId}/dashboard?memberLimit=3", 100L))
                // 검증: 각 집계 영역이 응답에 포함되어야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.meetingSummary.meetingName").value("봄소풍"))
                .andExpect(jsonPath("$.data.meetingSummary.accountNo").value("123-456-789"))
                .andExpect(jsonPath("$.data.expenses[0].merchantName").value("브런치카페"))
                .andExpect(jsonPath("$.data.timelines[0].postId").value(200L))
                .andExpect(jsonPath("$.data.feeStatus.paidMemberCount").value(3));
    }

    @Test
    void 인증되지_않은_대시보드_조회는_401을_반환한다() throws Exception {
        // 준비: 인증 실패만 확인하므로 서비스 스텁은 필요하지 않다.

        // 실행: 인증 없이 모임 대시보드를 조회한다.
        mockMvc.perform(get("/api/v1/meetings/100/dashboard"))
                // 검증: 공통 인증 에러 코드가 401로 반환되어야 한다.
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("AUTH_001"));
    }

    @Test
    void 대시보드_대상이_없으면_404를_반환한다() throws Exception {
        // 준비: 서비스에서 대시보드 없음 예외를 던지도록 설정한다.
        when(dashboardService.getDashboard(1L, 100L, 5))
                .thenThrow(new BusinessException(ErrorCode.DASHBOARD_NOT_AVAILABLE));

        // 실행: 존재하지 않는 모임 대시보드를 조회한다.
        mockMvc.perform(authenticatedGet("/api/v1/meetings/{meetingId}/dashboard", 100L))
                // 검증: 대시보드 전용 404 에러 코드가 응답되어야 한다.
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("DASH_001"));
    }
}
