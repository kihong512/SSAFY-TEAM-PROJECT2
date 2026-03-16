package com.backend.domain.notification.repository;

import com.backend.domain.notification.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findAllByUserUserIdOrderByCreatedAtDesc(Long userId);

    Optional<Notification> findByNotificationIdAndUserUserId(Long notificationId, Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update Notification n
            set n.isRead = true
            where n.user.userId = :userId
              and n.isRead = false
            """)
    int markAllAsRead(Long userId);
}
