package com.backend.global.auth;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.auth")
public record AuthProperties(
        Jwt jwt,
        Cookies cookies,
        Crypto crypto
) {
    public record Jwt(
            String secret,
            long accessTokenTtlSeconds,
            long refreshTokenTtlSeconds,
            long mfaChallengeTtlSeconds,
            long trustedDeviceTtlSeconds,
            long refreshGraceSeconds
    ) {
    }

    public record Cookies(
            boolean secure,
            String sameSite,
            String domain
    ) {
    }

    public record Crypto(
            String secret
    ) {
    }
}
