package com.backend.domain.auth.service;

import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.auth.AuthProperties;
import com.backend.global.auth.JwtTokenProvider;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Slf4j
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
        if (user.getUserId() == null) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "세션 발급에 필요한 사용자 식별자가 없습니다.");
        }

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
        log.debug("로그인 세션을 발급합니다. userId={}, provider={}, sessionId={}", user.getUserId(), user.getProvider(), sessionId);
        return buildTokenBundle(user, sessionId, refreshId, refreshExpiresAt);
    }

    @Transactional(readOnly = true)
    public TokenBundle refreshSession(String refreshToken) {
        JwtTokenProvider.TokenClaims claims = parseRefreshToken(refreshToken);
        RefreshSessionRecord sessionRecord = readRefreshSession(claims.sessionId());
        Instant now = Instant.now();

        if (!sessionRecord.userId().equals(claims.userId())) {
            log.warn("리프레시 세션 사용자 정보가 일치하지 않습니다. sessionId={}, tokenUserId={}, sessionUserId={}", claims.sessionId(), claims.userId(), sessionRecord.userId());
            throw new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN);
        }

        if (sessionRecord.expiresAt().isBefore(now)) {
            log.warn("만료된 리프레시 세션이 재사용되었습니다. sessionId={}, userId={}", claims.sessionId(), claims.userId());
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
            log.debug("리프레시 토큰을 재발급합니다. userId={}, provider={}, sessionId={}", user.getUserId(), user.getProvider(), claims.sessionId());
            return buildTokenBundle(user, claims.sessionId(), nextRefreshId, nextRefreshExpiresAt);
        }

        if (claims.tokenId().equals(sessionRecord.previousRefreshId())
                && sessionRecord.previousGraceUntil() != null
                && sessionRecord.previousGraceUntil().isAfter(now)) {
            log.debug("이전 리프레시 토큰의 grace 기간을 허용합니다. userId={}, provider={}, sessionId={}", user.getUserId(), user.getProvider(), claims.sessionId());
            return buildTokenBundle(user, claims.sessionId(), sessionRecord.currentRefreshId(), sessionRecord.expiresAt());
        }

        log.warn("리프레시 토큰 회전 검증에 실패했습니다. sessionId={}, userId={}", claims.sessionId(), claims.userId());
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
                sessionId,
                jwtTokenProvider.createAccessToken(user, sessionId, accessExpiresAt),
                jwtTokenProvider.createRefreshToken(user, sessionId, refreshId, refreshExpiresAt)
        );
    }

    private RefreshSessionRecord readRefreshSession(String sessionId) {
        String rawValue = redisTemplate.opsForValue().get(refreshKey(sessionId));
        if (rawValue == null) {
            log.warn("리프레시 세션이 Redis에 없습니다. sessionId={}", sessionId);
            throw new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN);
        }

        try {
            return objectMapper.readValue(rawValue, RefreshSessionRecord.class);
        } catch (JsonProcessingException e) {
            log.warn("리프레시 세션 직렬화 데이터를 읽지 못했습니다. sessionId={}", sessionId);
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

    private JwtTokenProvider.TokenClaims parseRefreshToken(String refreshToken) {
        try {
            return jwtTokenProvider.parseRefreshToken(refreshToken);
        } catch (BusinessException e) {
            if (e.getErrorCode() == ErrorCode.INVALID_REFRESH_TOKEN) {
                log.debug("리프레시 토큰 파싱에 실패했습니다.");
            }
            throw e;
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
            String sessionId,
            String accessToken,
            String refreshToken
    ) {
    }
}
