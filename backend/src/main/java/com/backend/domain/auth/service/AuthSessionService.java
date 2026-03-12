package com.backend.domain.auth.service;

import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.auth.AuthProperties;
import com.backend.global.auth.JwtTokenProvider;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthSessionService {

    private static final String REFRESH_SESSION_PREFIX = "auth:refresh:";

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final AuthProperties authProperties;
    private final JwtTokenProvider jwtTokenProvider;
    private final UserQueryService userQueryService;

    @Transactional(readOnly = true)
    public TokenBundle issueSession(User user) {
        String sessionId = UUID.randomUUID().toString();
        String refreshId = UUID.randomUUID().toString();
        Instant refreshExpiresAt = Instant.now().plusSeconds(authProperties.jwt().refreshTokenTtlSeconds());
        saveRefreshSession(sessionId, new RefreshSessionRecord(
                user.getUserId(),
                user.getProvider(),
                refreshId,
                null,
                null,
                refreshExpiresAt
        ));
        return buildTokenBundle(user, sessionId, refreshId, refreshExpiresAt);
    }

    @Transactional(readOnly = true)
    public TokenBundle refreshSession(String refreshToken) {
        JwtTokenProvider.TokenClaims claims = jwtTokenProvider.parseRefreshToken(refreshToken);
        RefreshSessionRecord sessionRecord = readRefreshSession(claims.sessionId());

        if (!sessionRecord.userId().equals(claims.userId()) || sessionRecord.expiresAt().isBefore(Instant.now())) {
            throw new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN);
        }

        User user = userQueryService.getByIdOrThrow(claims.userId());

        if (claims.tokenId().equals(sessionRecord.currentRefreshId())) {
            String nextRefreshId = UUID.randomUUID().toString();
            Instant nextRefreshExpiresAt = Instant.now().plusSeconds(authProperties.jwt().refreshTokenTtlSeconds());
            saveRefreshSession(claims.sessionId(), new RefreshSessionRecord(
                    sessionRecord.userId(),
                    sessionRecord.provider(),
                    nextRefreshId,
                    sessionRecord.currentRefreshId(),
                    Instant.now().plusSeconds(authProperties.jwt().refreshGraceSeconds()),
                    nextRefreshExpiresAt
            ));
            return buildTokenBundle(user, claims.sessionId(), nextRefreshId, nextRefreshExpiresAt);
        }

        if (claims.tokenId().equals(sessionRecord.previousRefreshId())
                && sessionRecord.previousGraceUntil() != null
                && sessionRecord.previousGraceUntil().isAfter(Instant.now())) {
            return buildTokenBundle(user, claims.sessionId(), sessionRecord.currentRefreshId(), sessionRecord.expiresAt());
        }

        throw new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN);
    }

    public void revokeSession(String refreshToken) {
        try {
            JwtTokenProvider.TokenClaims claims = jwtTokenProvider.parseRefreshToken(refreshToken);
            redisTemplate.delete(refreshKey(claims.sessionId()));
        } catch (BusinessException ignored) {
            // Ignore invalid refresh token during logout.
        }
    }

    private TokenBundle buildTokenBundle(User user, String sessionId, String refreshId, Instant refreshExpiresAt) {
        Instant accessExpiresAt = Instant.now().plusSeconds(authProperties.jwt().accessTokenTtlSeconds());
        return new TokenBundle(
                jwtTokenProvider.createAccessToken(user, sessionId, accessExpiresAt),
                jwtTokenProvider.createRefreshToken(user, sessionId, refreshId, refreshExpiresAt)
        );
    }

    private RefreshSessionRecord readRefreshSession(String sessionId) {
        String rawValue = redisTemplate.opsForValue().get(refreshKey(sessionId));
        if (rawValue == null) {
            throw new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN);
        }

        try {
            return objectMapper.readValue(rawValue, RefreshSessionRecord.class);
        } catch (JsonProcessingException e) {
            throw new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN);
        }
    }

    private void saveRefreshSession(String sessionId, RefreshSessionRecord refreshSessionRecord) {
        try {
            redisTemplate.opsForValue().set(
                    refreshKey(sessionId),
                    objectMapper.writeValueAsString(refreshSessionRecord),
                    Duration.ofSeconds(authProperties.jwt().refreshTokenTtlSeconds() + authProperties.jwt().refreshGraceSeconds())
            );
        } catch (JsonProcessingException e) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "Failed to persist refresh session.");
        }
    }

    private String refreshKey(String sessionId) {
        return REFRESH_SESSION_PREFIX + sessionId;
    }

    private record RefreshSessionRecord(
            Long userId,
            String provider,
            String currentRefreshId,
            String previousRefreshId,
            Instant previousGraceUntil,
            Instant expiresAt
    ) {
    }

    public record TokenBundle(
            String accessToken,
            String refreshToken
    ) {
    }
}
