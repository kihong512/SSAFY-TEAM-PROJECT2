package com.backend.global.auth;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
public class AuthCookieService {

    private final CookieUtils cookieUtils;
    private final AuthProperties authProperties;

    public AuthCookieService(CookieUtils cookieUtils, AuthProperties authProperties) {
        this.cookieUtils = cookieUtils;
        this.authProperties = authProperties;
    }

    public void writeAccessToken(HttpServletResponse response, String token) {
        cookieUtils.addCookie(
                response,
                CookieNames.ACCESS_TOKEN,
                token,
                Duration.ofSeconds(authProperties.jwt().accessTokenTtlSeconds()),
                true
        );
    }

    public void writeRefreshToken(HttpServletResponse response, String token) {
        cookieUtils.addCookie(
                response,
                CookieNames.REFRESH_TOKEN,
                token,
                Duration.ofSeconds(authProperties.jwt().refreshTokenTtlSeconds()),
                true
        );
    }

    public void writeMfaChallenge(HttpServletResponse response, String challengeId) {
        cookieUtils.addCookie(
                response,
                CookieNames.MFA_CHALLENGE,
                challengeId,
                Duration.ofSeconds(authProperties.jwt().mfaChallengeTtlSeconds()),
                true
        );
    }

    public void writeTrustedDevice(HttpServletResponse response, String trustedDeviceToken) {
        cookieUtils.addCookie(
                response,
                CookieNames.TRUSTED_DEVICE,
                trustedDeviceToken,
                Duration.ofSeconds(authProperties.jwt().trustedDeviceTtlSeconds()),
                true
        );
    }

    public void clearSessionCookies(HttpServletResponse response) {
        cookieUtils.expireCookie(response, CookieNames.ACCESS_TOKEN, true);
        cookieUtils.expireCookie(response, CookieNames.REFRESH_TOKEN, true);
        cookieUtils.expireCookie(response, CookieNames.MFA_CHALLENGE, true);
        cookieUtils.expireCookie(response, CookieNames.CSRF_TOKEN, false);
    }

    public void clearMfaChallengeCookie(HttpServletResponse response) {
        cookieUtils.expireCookie(response, CookieNames.MFA_CHALLENGE, true);
    }
}
