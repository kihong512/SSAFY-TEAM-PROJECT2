package com.backend.global.auth;

import com.backend.domain.auth.service.AuthSessionService;
import com.backend.domain.auth.service.MfaService;
import com.backend.domain.auth.service.SocialAuthService;
import com.backend.domain.user.entity.User;
import com.backend.global.config.FrontendProperties;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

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
        try {
            OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;
            OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
            User user = socialAuthService.processOAuthLogin(
                    oauthToken.getAuthorizedClientRegistrationId(),
                    oAuth2User.getAttributes()
            );

            authCookieService.clearSessionCookies(response);

            String trustedDeviceToken = cookieUtils.getCookieValue(request, CookieNames.TRUSTED_DEVICE).orElse(null);
            if (mfaService.requiresChallenge(user, trustedDeviceToken)) {
                authCookieService.writeMfaChallenge(response, mfaService.createChallenge(user));
            } else {
                AuthSessionService.TokenBundle tokenBundle = authSessionService.issueSession(user);
                authCookieService.writeAccessToken(response, tokenBundle.accessToken());
                authCookieService.writeRefreshToken(response, tokenBundle.refreshToken());
            }

            response.sendRedirect(frontendProperties.baseUrl() + "/auth/callback");
        } catch (Exception e) {
            response.sendRedirect(frontendProperties.baseUrl() + "/login?error=social_auth");
        }
    }
}
