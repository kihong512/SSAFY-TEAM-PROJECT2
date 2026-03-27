package com.backend.domain.notification.controller;

import com.backend.domain.notification.dto.response.NotificationItem;
import com.backend.domain.notification.service.NotificationService;
import com.backend.global.auth.UserPrincipal;
import com.backend.global.response.ApiResponse;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ApiResponse<List<NotificationItem>> getNotifications(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ApiResponse.success(notificationService.getNotifications(principal.userId()));
    }

    @PatchMapping("/{notificationId}/read")
    public ApiResponse<Void> markAsRead(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long notificationId
    ) {
        notificationService.markAsRead(principal.userId(), notificationId);
        return ApiResponse.success(null, "알림을 읽음 처리했습니다.");
    }

    @PatchMapping("/read-all")
    public ApiResponse<Void> markAllAsRead(@AuthenticationPrincipal UserPrincipal principal) {
        notificationService.markAllAsRead(principal.userId());
        return ApiResponse.success(null, "모든 알림을 읽음 처리했습니다.");
    }

    @DeleteMapping("/{notificationId}")
    public ApiResponse<Void> deleteNotification(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long notificationId
    ) {
        notificationService.delete(principal.userId(), notificationId);
        return ApiResponse.success(null, "알림을 삭제했습니다.");
    }
}
