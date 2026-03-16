package com.backend.global.auth;

import com.backend.global.exception.BusinessException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final CookieUtils cookieUtils;
    private final JwtTokenProvider jwtTokenProvider;

    public JwtAuthenticationFilter(CookieUtils cookieUtils, JwtTokenProvider jwtTokenProvider) {
        this.cookieUtils = cookieUtils;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            cookieUtils.getCookieValue(request, CookieNames.ACCESS_TOKEN).ifPresent(token -> {
                try {
                    JwtTokenProvider.TokenClaims claims = jwtTokenProvider.parseAccessToken(token);
                    UserPrincipal principal = new UserPrincipal(claims.userId(), claims.provider(), claims.sessionId());
                    UsernamePasswordAuthenticationToken authenticationToken = new UsernamePasswordAuthenticationToken(
                            principal,
                            null,
                            List.of(new SimpleGrantedAuthority("ROLE_USER"))
                    );
                    authenticationToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authenticationToken);
                } catch (BusinessException ignored) {
                    SecurityContextHolder.clearContext();
                }
            });
        }

        filterChain.doFilter(request, response);
    }
}
