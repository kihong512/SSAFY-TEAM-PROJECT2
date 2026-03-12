package com.backend.domain.user.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "user_mfa")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserMfa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_mfa_id")
    private Long userMfaId;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "enrollment_status", nullable = false, length = 20)
    private MfaEnrollmentStatus enrollmentStatus;

    @Column(name = "secret_enc", length = 1000)
    private String secretEnc;

    @Column(name = "enabled_at")
    private LocalDateTime enabledAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Builder
    private UserMfa(User user, MfaEnrollmentStatus enrollmentStatus, String secretEnc, LocalDateTime enabledAt) {
        this.user = user;
        this.enrollmentStatus = enrollmentStatus;
        this.secretEnc = secretEnc;
        this.enabledAt = enabledAt;
    }

    public static UserMfa pending(User user) {
        return UserMfa.builder()
                .user(user)
                .enrollmentStatus(MfaEnrollmentStatus.PENDING)
                .build();
    }

    public boolean isEnabled() {
        return enrollmentStatus == MfaEnrollmentStatus.ENABLED && secretEnc != null;
    }

    public void markDeferred() {
        this.enrollmentStatus = MfaEnrollmentStatus.DEFERRED;
    }

    public void enable(String secretEnc) {
        this.secretEnc = secretEnc;
        this.enrollmentStatus = MfaEnrollmentStatus.ENABLED;
        this.enabledAt = LocalDateTime.now();
    }

    public void disable() {
        this.secretEnc = null;
        this.enrollmentStatus = MfaEnrollmentStatus.DEFERRED;
        this.enabledAt = null;
    }
}
