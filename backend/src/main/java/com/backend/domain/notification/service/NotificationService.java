package com.backend.domain.notification.service;

import com.backend.domain.notification.dto.NotificationDto;
import com.backend.domain.notification.entity.Notification;
import com.backend.domain.notification.repository.NotificationRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserQueryService userQueryService;

    public List<NotificationDto.NotificationItem> getNotifications(Long userId) {
        return notificationRepository.findAllByUserUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(NotificationDto.NotificationItem::from)
                .toList();
    }

    @Transactional
    public void markAsRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findByNotificationIdAndUserUserId(notificationId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOTIFICATION_NOT_FOUND));
        notification.markAsRead();
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        notificationRepository.markAllAsRead(userId);
    }

    @Transactional
    public void send(Long userId, String type, String title, String body, String targetUrl) {
        User user = userQueryService.getByIdOrThrow(userId);
        notificationRepository.save(Notification.create(user, type, title, body, targetUrl));
    }

    @Transactional
    public void sendBulk(Collection<Long> userIds, String type, String title, String body, String targetUrl) {
        for (Long userId : userIds) {
            send(userId, type, title, body, targetUrl);
        }
    }
}
