package com.backend.global.auth;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.util.Arrays;
import java.util.Optional;

@Component
public class CookieUtils {

    private final AuthProperties authProperties;

    public CookieUtils(AuthProperties authProperties) {
        this.authProperties = authProperties;
    }

    public void addCookie(HttpServletResponse response, String name, String value, Duration duration, boolean httpOnly) {
        ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(name, value)
                .httpOnly(httpOnly)
                .secure(authProperties.cookies().secure())
                .path("/")
                .sameSite(authProperties.cookies().sameSite())
                .maxAge(duration);

        if (StringUtils.hasText(authProperties.cookies().domain())) {
            builder.domain(authProperties.cookies().domain());
        }

        response.addHeader(HttpHeaders.SET_COOKIE, builder.build().toString());
    }

    public void expireCookie(HttpServletResponse response, String name, boolean httpOnly) {
        addCookie(response, name, "", Duration.ZERO, httpOnly);
    }

    public Optional<String> getCookieValue(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return Optional.empty();
        }

        return Arrays.stream(cookies)
                .filter(cookie -> name.equals(cookie.getName()))
                .map(Cookie::getValue)
                .findFirst()
                .filter(StringUtils::hasText);
    }
}
