package com.backend.domain.user.entity;

import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@Table(name = "users")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long userId;

    @Column(unique = true, nullable = false, length = 50)
    private String userKey; // SSAFY API userKey

    @Column(unique = true, nullable = false, length = 100)
    private String email;

    @Column(length = 20)
    private String phone;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 255)
    private String profileImg;

    @Column(nullable = false, length = 20)
    private String provider; // KAKAO, GOOGLE

    @Column(nullable = false, length = 100)
    private String providerId; // 소셜  로그인의 고유 ID

    @Builder
    public User(String userKey, String email, String phone, String name, String profileImg, String provider, String providerId) {
        this.userKey = userKey;
        this.email = email;
        this.phone = phone;
        this.name = name;
        this.profileImg = profileImg;
        this.provider = provider;
        this.providerId = providerId;
    }

    public void updateProfile(String name, String profileImg, String phone) {
        this.name = name;
        this.profileImg = profileImg;
        this.phone = phone;
    }

    public void updateUserKey(String userKey) {
        this.userKey = userKey;
    }
}
