package com.backend.domain.user.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(
        name = "user",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_user_provider_provider_id", columnNames = {"provider", "provider_id"}),
                @UniqueConstraint(name = "uk_user_user_key", columnNames = "user_key")
        }
)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "user_key", nullable = false, length = 50)
    private String userKey;

    @Column(name = "email", nullable = false, length = 100)
    private String email;

    @Column(name = "phone", length = 20)
    private String phone;

    @Column(name = "name", nullable = false, length = 20)
    private String name;

    @Column(name = "profile_img", length = 500)
    private String profileImg;

    @Column(name = "provider", nullable = false, length = 20)
    private String provider;

    @Column(name = "provider_id", nullable = false, length = 100)
    private String providerId;

    @Column(name = "is_deleted", nullable = false)
    private boolean isDeleted = false;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Builder
    private User(
            String userKey,
            String email,
            String phone,
            String name,
            String profileImg,
            String provider,
            String providerId
    ) {
        this.userKey = userKey;
        this.email = email;
        this.phone = phone;
        this.name = name;
        this.profileImg = profileImg;
        this.provider = provider;
        this.providerId = providerId;
    }

    public static User create(
            String userKey,
            String email,
            String name,
            String profileImg,
            String provider,
            String providerId
    ) {
        return User.builder()
                .userKey(userKey)
                .email(email)
                .name(name)
                .profileImg(profileImg)
                .provider(provider)
                .providerId(providerId)
                .build();
    }

    public void updateOAuthProfile(String email, String name, String profileImg) {
        this.email = email;
        this.name = name;
        this.profileImg = profileImg;
    }

    public void assignUserKey(String userKey) {
        this.userKey = userKey;
    }

    public void softDelete() {
        this.isDeleted = true;
    }

    public void restore() {
        this.isDeleted = false;
    }
}
