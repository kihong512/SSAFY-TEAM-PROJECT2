package com.backend.domain.auth.service;

import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import org.springframework.util.StringUtils;

import java.util.Map;
import java.util.Objects;

public record SocialUserInfo(
        String provider,
        String providerId,
        String email,
        String name,
        String profileImg
) {

    @SuppressWarnings("unchecked")
    public static SocialUserInfo from(String provider, Map<String, Object> attributes) {
        String normalizedProvider = provider.toLowerCase();

        if ("google".equals(normalizedProvider)) {
            String email = value(attributes.get("email"));
            requireEmail(email);
            return new SocialUserInfo(
                    normalizedProvider,
                    value(attributes.get("sub")),
                    email,
                    fallbackName(value(attributes.get("name")), email),
                    value(attributes.get("picture"))
            );
        }

        if ("kakao".equals(normalizedProvider)) {
            Map<String, Object> kakaoAccount = (Map<String, Object>) attributes.getOrDefault("kakao_account", Map.of());
            Map<String, Object> profile = (Map<String, Object>) kakaoAccount.getOrDefault("profile", Map.of());
            String email = value(kakaoAccount.get("email"));
            requireEmail(email);
            return new SocialUserInfo(
                    normalizedProvider,
                    value(attributes.get("id")),
                    email,
                    fallbackName(value(profile.get("nickname")), email),
                    value(profile.get("profile_image_url"))
            );
        }

        throw new BusinessException(ErrorCode.INVALID_PROVIDER);
    }

    private static void requireEmail(String email) {
        if (!StringUtils.hasText(email)) {
            throw new BusinessException(ErrorCode.SOCIAL_EMAIL_REQUIRED);
        }
    }

    private static String fallbackName(String name, String email) {
        if (StringUtils.hasText(name)) {
            return name;
        }
        return email.split("@")[0];
    }

    private static String value(Object rawValue) {
        return Objects.toString(rawValue, null);
    }
}
