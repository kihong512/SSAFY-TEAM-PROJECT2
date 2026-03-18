package com.backend.domain.notification.dto.response;

import com.backend.domain.notification.entity.Notification;

import java.time.LocalDateTime;

public record NotificationItem(
        Long notificationId,
        String type,
        String title,
        String body,
        boolean isRead,
        String targetUrl,
        LocalDateTime createdAt
) {
    public static NotificationItem from(Notification notification) {
        return new NotificationItem(
                notification.getNotificationId(),
                notification.getType(),
                notification.getTitle(),
                notification.getBody(),
                notification.isRead(),
                notification.getTargetUrl(),
                notification.getCreatedAt()
        );
    }
}
