package com.backend.domain.auth.service;

import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.auth.AuthProperties;
import com.backend.global.auth.JwtTokenProvider;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthSessionServiceTest {

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    @Mock
    private UserQueryService userQueryService;

    @Test
    void 세션_발급_토큰에는_실제_사용자_식별자가_포함된다() {
        AuthProperties authProperties = new AuthProperties(
                new AuthProperties.Jwt(
                        "0123456789abcdef0123456789abcdef",
                        1800,
                        1209600,
                        300,
                        2592000,
                        30
                ),
                new AuthProperties.Cookies(false, "Lax", ""),
                new AuthProperties.Crypto("0123456789abcdef0123456789abcdef")
        );
        JwtTokenProvider jwtTokenProvider = new JwtTokenProvider(authProperties);
        AuthSessionService authSessionService = new AuthSessionService(
                redisTemplate,
                new ObjectMapper().findAndRegisterModules(),
                authProperties,
                jwtTokenProvider,
                userQueryService
        );
        User user = User.create(
                "user-key-1",
                "user1@test.com",
                "사용자1",
                null,
                "google",
                "provider-1"
        );

        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        ReflectionTestUtils.setField(user, "userId", 1L);

        AuthSessionService.TokenBundle tokenBundle = authSessionService.issueSession(user);

        JwtTokenProvider.TokenClaims accessClaims = jwtTokenProvider.parseAccessToken(tokenBundle.accessToken());
        JwtTokenProvider.TokenClaims refreshClaims = jwtTokenProvider.parseRefreshToken(tokenBundle.refreshToken());

        assertThat(tokenBundle.sessionId()).isNotBlank();
        assertThat(accessClaims.userId()).isEqualTo(1L);
        assertThat(accessClaims.sessionId()).isEqualTo(tokenBundle.sessionId());
        assertThat(refreshClaims.userId()).isEqualTo(1L);
        assertThat(refreshClaims.sessionId()).isEqualTo(tokenBundle.sessionId());
        assertThat(refreshClaims.tokenId()).isNotBlank();

        verify(valueOperations).set(eq("auth:refresh:" + tokenBundle.sessionId()), anyString(), any(Duration.class));
    }
}
