package com.backend.domain.notification.entity;

import com.backend.domain.user.entity.User;
import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Notification extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long notificationId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 50)
    private String type; // MEETING_INVITE, DUES_REQUEST, etc.

    @Column(nullable = false, length = 100)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(nullable = false)
    private boolean isRead;

    @Builder
    private Notification(User user, String type, String title, String body) {
        this.user = user;
        this.type = type;
        this.title = title;
        this.body = body;
        this.isRead = false;
    }

    public static Notification create(User user, String type, String title, String body) {
        return Notification.builder()
                .user(user)
                .type(type)
                .title(title)
                .body(body)
                .build();
    }

    public void markAsRead() {
        this.isRead = true;
    }
}
