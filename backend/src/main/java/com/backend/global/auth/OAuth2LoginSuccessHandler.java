package com.backend.global.auth;

import com.backend.domain.auth.service.AuthSessionService;
import com.backend.domain.auth.service.MfaService;
import com.backend.domain.auth.service.SocialAuthService;
import com.backend.domain.user.entity.User;
import com.backend.global.config.FrontendProperties;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Slf4j
@Component
@RequiredArgsConstructor
public class OAuth2LoginSuccessHandler implements AuthenticationSuccessHandler {

    private final SocialAuthService socialAuthService;
    private final MfaService mfaService;
    private final AuthSessionService authSessionService;
    private final AuthCookieService authCookieService;
    private final CookieUtils cookieUtils;
    private final FrontendProperties frontendProperties;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication)
            throws IOException, ServletException {
        String registrationId = "unknown";
        try {
            OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;
            registrationId = oauthToken.getAuthorizedClientRegistrationId();
            OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
            User user = socialAuthService.processOAuthLogin(
                    registrationId,
                    oAuth2User.getAttributes()
            );

            authCookieService.clearSessionCookies(response);

            String trustedDeviceToken = cookieUtils.getCookieValue(request, CookieNames.TRUSTED_DEVICE).orElse(null);
            if (mfaService.requiresChallenge(user, trustedDeviceToken)) {
                String challengeId = mfaService.createChallenge(user);
                log.debug("MFA 챌린지를 발급했습니다. userId={}, provider={}", user.getUserId(), user.getProvider());
                authCookieService.writeMfaChallenge(response, challengeId);
            } else {
                AuthSessionService.TokenBundle tokenBundle = authSessionService.issueSession(user);
                log.debug("소셜 로그인 세션을 브라우저에 전달합니다. userId={}, provider={}, sessionId={}", user.getUserId(), user.getProvider(), tokenBundle.sessionId());
                authCookieService.writeAccessToken(response, tokenBundle.accessToken());
                authCookieService.writeRefreshToken(response, tokenBundle.refreshToken());
            }

            response.sendRedirect(frontendProperties.baseUrl() + "/auth/callback");
        } catch (Exception e) {
            String errorKey = resolveLoginErrorKey(e);
            String errorCode = extractErrorCode(e);
            log.error("소셜 로그인 처리 중 오류가 발생했습니다. registrationId={}, errorCode={}, error={}",
                    registrationId,
                    errorCode,
                    e.getMessage(),
                    e);
            response.sendRedirect(frontendProperties.baseUrl() + "/login?error=" + errorKey);
        }
    }

    private String resolveLoginErrorKey(Exception exception) {
        if (exception instanceof BusinessException businessException) {
            if (businessException.getErrorCode() == ErrorCode.SSAFY_MEMBER_LOOKUP_FAILED) {
                return "ssafy_member_lookup_failed";
            }
            if (businessException.getErrorCode() == ErrorCode.SSAFY_TIMEOUT) {
                return "ssafy_timeout";
            }
        }
        return "social_auth";
    }

    private String extractErrorCode(Exception exception) {
        if (exception instanceof BusinessException businessException) {
            return businessException.getErrorCode().getCode();
        }
        return exception.getClass().getSimpleName();
    }
}
