package com.backend.domain.notification.controller;

import com.backend.domain.notification.dto.response.NotificationItem;
import com.backend.domain.notification.service.NotificationService;
import com.backend.global.auth.CsrfCookieFilter;
import com.backend.global.auth.JwtAuthenticationFilter;
import com.backend.global.auth.OriginValidationFilter;
import com.backend.global.config.FileStorageConfig;
import com.backend.global.config.SecurityConfig;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.security.TestSecurityConfig;
import java.time.LocalDateTime;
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

import static com.backend.support.web.TestRequestBuilders.authenticatedDelete;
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
        NotificationItem notification = new NotificationItem(
                10L,
                "CARD_PAYMENT_COMPLETED",
                "카드 결제 완료",
                "12,000원 결제가 완료되었습니다.",
                false,
                "/timeline/200",
                LocalDateTime.of(2026, 3, 16, 10, 0)
        );
        when(notificationService.getNotifications(1L)).thenReturn(List.of(notification));

        mockMvc.perform(authenticatedGet("/api/v1/notifications"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].notificationId").value(10L))
                .andExpect(jsonPath("$.data[0].targetUrl").value("/timeline/200"))
                .andExpect(jsonPath("$.data[0].isRead").value(false));
    }

    @Test
    void 알림_읽음처리는_message를_포함해_반환한다() throws Exception {
        mockMvc.perform(authenticatedJsonPatch(
                        "/api/v1/notifications/{notificationId}/read",
                        () -> new com.fasterxml.jackson.databind.ObjectMapper(),
                        null,
                        10L
                ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void 알림_삭제는_message를_포함해_반환한다() throws Exception {
        mockMvc.perform(authenticatedDelete("/api/v1/notifications/{notificationId}", 10L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void 인증되지_않은_알림_조회는_401을_반환한다() throws Exception {
        mockMvc.perform(get("/api/v1/notifications"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("AUTH_001"));
    }

    @Test
    void 존재하지_않는_알림을_읽음처리하면_404를_반환한다() throws Exception {
        doThrow(new BusinessException(ErrorCode.NOTIFICATION_NOT_FOUND))
                .when(notificationService)
                .markAsRead(1L, 10L);

        mockMvc.perform(authenticatedJsonPatch(
                        "/api/v1/notifications/{notificationId}/read",
                        () -> new com.fasterxml.jackson.databind.ObjectMapper(),
                        null,
                        10L
                ))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("NOTI_001"));
    }

    @Test
    void 존재하지_않는_알림을_삭제하면_404를_반환한다() throws Exception {
        doThrow(new BusinessException(ErrorCode.NOTIFICATION_NOT_FOUND))
                .when(notificationService)
                .delete(1L, 10L);

        mockMvc.perform(authenticatedDelete("/api/v1/notifications/{notificationId}", 10L))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("NOTI_001"));
    }
}
