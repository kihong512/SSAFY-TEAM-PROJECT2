package com.backend.domain.user.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "user_mfa_trusted_device")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserMfaTrustedDevice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "trusted_device_id")
    private Long trustedDeviceId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "token_hash", nullable = false, length = 200)
    private String tokenHash;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "last_used_at")
    private LocalDateTime lastUsedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Builder
    private UserMfaTrustedDevice(User user, String tokenHash, LocalDateTime expiresAt, LocalDateTime lastUsedAt) {
        this.user = user;
        this.tokenHash = tokenHash;
        this.expiresAt = expiresAt;
        this.lastUsedAt = lastUsedAt;
    }

    public static UserMfaTrustedDevice create(User user, String tokenHash, LocalDateTime expiresAt) {
        return UserMfaTrustedDevice.builder()
                .user(user)
                .tokenHash(tokenHash)
                .expiresAt(expiresAt)
                .lastUsedAt(LocalDateTime.now())
                .build();
    }

    public boolean isExpired() {
        return expiresAt.isBefore(LocalDateTime.now());
    }

    public void touch() {
        this.lastUsedAt = LocalDateTime.now();
    }
}
