package com.backend.domain.notification.service;

import com.backend.domain.notification.dto.response.NotificationItem;
import com.backend.domain.notification.entity.Notification;
import com.backend.domain.notification.repository.NotificationRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import java.util.Collection;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserQueryService userQueryService;

    public List<NotificationItem> getNotifications(Long userId) {
        return notificationRepository.findAllByUserUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(NotificationItem::from)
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
    public void delete(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findByNotificationIdAndUserUserId(notificationId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOTIFICATION_NOT_FOUND));
        notificationRepository.delete(notification);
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
