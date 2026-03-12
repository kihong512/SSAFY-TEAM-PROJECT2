package com.backend.global.auth;

public record UserPrincipal(
        Long userId,
        String provider,
        String sessionId
) {
}
