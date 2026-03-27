package com.backend.global.auth;

import com.backend.domain.auth.service.AuthSessionService;
import com.backend.domain.auth.service.MfaService;
import com.backend.domain.auth.service.SocialAuthService;
import com.backend.global.config.FrontendProperties;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OAuth2LoginSuccessHandlerTest {

    @Mock
    private SocialAuthService socialAuthService;

    @Mock
    private MfaService mfaService;

    @Mock
    private AuthSessionService authSessionService;

    @Mock
    private AuthCookieService authCookieService;

    @Mock
    private CookieUtils cookieUtils;

    private OAuth2LoginSuccessHandler oAuth2LoginSuccessHandler;

    @BeforeEach
    void setUp() {
        oAuth2LoginSuccessHandler = new OAuth2LoginSuccessHandler(
                socialAuthService,
                mfaService,
                authSessionService,
                authCookieService,
                cookieUtils,
                new FrontendProperties("http://localhost:3000", List.of("http://localhost:3000"))
        );
    }

    @Test
    void SSAFY_회원조회실패면_전용_에러키로_리다이렉트한다() throws Exception {
        OAuth2AuthenticationToken authentication = createAuthentication();
        when(socialAuthService.processOAuthLogin(eq("google"), anyMap()))
                .thenThrow(new BusinessException(ErrorCode.SSAFY_MEMBER_LOOKUP_FAILED, "존재하지 않는 ID입니다."));

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        oAuth2LoginSuccessHandler.onAuthenticationSuccess(request, response, authentication);

        assertThat(response.getRedirectedUrl()).isEqualTo("http://localhost:3000/login?error=ssafy_member_lookup_failed");
    }

    @Test
    void SSAFY_타임아웃이면_타임아웃_에러키로_리다이렉트한다() throws Exception {
        OAuth2AuthenticationToken authentication = createAuthentication();
        when(socialAuthService.processOAuthLogin(eq("google"), anyMap()))
                .thenThrow(new BusinessException(ErrorCode.SSAFY_TIMEOUT, "응답 시간이 초과되었습니다."));

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        oAuth2LoginSuccessHandler.onAuthenticationSuccess(request, response, authentication);

        assertThat(response.getRedirectedUrl()).isEqualTo("http://localhost:3000/login?error=ssafy_timeout");
    }

    private OAuth2AuthenticationToken createAuthentication() {
        OAuth2User oAuth2User = new DefaultOAuth2User(
                List.of(),
                Map.of(
                        "sub", "provider-1",
                        "email", "user@test.com",
                        "name", "테스터"
                ),
                "sub"
        );
        return new OAuth2AuthenticationToken(oAuth2User, List.of(), "google");
    }
}
