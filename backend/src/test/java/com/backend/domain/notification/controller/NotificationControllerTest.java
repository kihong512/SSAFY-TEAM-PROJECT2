package com.backend.domain.notification.controller;

import com.backend.domain.notification.dto.NotificationDto;
import com.backend.domain.notification.service.NotificationService;
import com.backend.global.auth.CsrfCookieFilter;
import com.backend.global.auth.JwtAuthenticationFilter;
import com.backend.global.auth.OriginValidationFilter;
import com.backend.global.config.FileStorageConfig;
import com.backend.global.config.SecurityConfig;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.security.TestSecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.Import;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static com.backend.support.web.TestRequestBuilders.authenticatedGet;
import static com.backend.support.web.TestRequestBuilders.authenticatedJsonPatch;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        controllers = NotificationController.class,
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
class NotificationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private NotificationService notificationService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    void 알림_목록조회는_targetUrl을_포함해_반환한다() throws Exception {
        // 준비: 알림 목록 조회 결과에 targetUrl과 읽음 여부가 포함되도록 구성한다.
        NotificationDto.NotificationItem notification = new NotificationDto.NotificationItem(
                10L,
                "CARD_PAYMENT_COMPLETED",
                "카드 결제 완료",
                "12,000원 결제가 완료되었습니다.",
                false,
                "/timeline/200",
                LocalDateTime.of(2026, 3, 16, 10, 0)
        );
        when(notificationService.getNotifications(1L)).thenReturn(List.of(notification));

        // 실행: 인증된 사용자가 알림 목록을 조회한다.
        mockMvc.perform(authenticatedGet("/api/v1/notifications"))
                // 검증: 응답 데이터에 targetUrl과 읽음 여부가 함께 포함되어야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].notificationId").value(10L))
                .andExpect(jsonPath("$.data[0].targetUrl").value("/timeline/200"))
                .andExpect(jsonPath("$.data[0].isRead").value(false));
    }

    @Test
    void 알림_읽음처리는_message를_포함해_반환한다() throws Exception {
        // 준비: 읽음 처리 성공 시에는 서비스 목만 있으면 충분하다.

        // 실행: 인증된 사용자가 단건 알림 읽음 처리를 요청한다.
        mockMvc.perform(authenticatedJsonPatch("/api/v1/notifications/{notificationId}/read", () -> new com.fasterxml.jackson.databind.ObjectMapper(), null, 10L))
                // 검증: 성공 응답과 공통 message가 내려와야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void 인증되지_않은_알림_조회는_401을_반환한다() throws Exception {
        // 준비: 인증 실패만 검증하므로 서비스 스텁은 필요하지 않다.

        // 실행: 인증 없이 알림 목록 조회를 호출한다.
        mockMvc.perform(get("/api/v1/notifications"))
                // 검증: 공통 인증 에러가 401로 반환되어야 한다.
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("AUTH_001"));
    }

    @Test
    void 존재하지_않는_알림을_읽음처리하면_404를_반환한다() throws Exception {
        // 준비: 서비스에서 알림 없음 예외를 던지도록 설정한다.
        doThrow(new BusinessException(ErrorCode.NOTIFICATION_NOT_FOUND))
                .when(notificationService)
                .markAsRead(1L, 10L);

        // 실행: 존재하지 않는 알림 읽음 처리를 요청한다.
        mockMvc.perform(authenticatedJsonPatch("/api/v1/notifications/{notificationId}/read", () -> new com.fasterxml.jackson.databind.ObjectMapper(), null, 10L))
                // 검증: 알림 전용 404 에러 코드가 내려와야 한다.
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("NOTI_001"));
    }
}
