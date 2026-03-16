package com.backend.global.auth;

import com.backend.global.config.FrontendProperties;
import com.backend.global.exception.ErrorCode;
import com.backend.global.response.ApiResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.URI;
import java.util.Set;

@Component
public class OriginValidationFilter extends OncePerRequestFilter {

    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");

    private final Set<String> allowedOrigins;
    private final ObjectMapper objectMapper;

    public OriginValidationFilter(FrontendProperties frontendProperties, ObjectMapper objectMapper) {
        this.allowedOrigins = Set.copyOf(frontendProperties.expandedAllowedOrigins());
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return SAFE_METHODS.contains(request.getMethod().toUpperCase());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String origin = request.getHeader("Origin");
        String referer = request.getHeader("Referer");

        if (isAllowedOrigin(origin) || isAllowedReferer(referer)) {
            filterChain.doFilter(request, response);
            return;
        }

        response.setStatus(ErrorCode.FORBIDDEN.getHttpStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getWriter(), ApiResponse.error(ErrorCode.FORBIDDEN, "Invalid request origin."));
    }

    private boolean isAllowedOrigin(String origin) {
        return origin != null && allowedOrigins.contains(origin);
    }

    private boolean isAllowedReferer(String referer) {
        if (referer == null) {
            return false;
        }

        try {
            URI uri = URI.create(referer);
            String refererOrigin = uri.getScheme() + "://" + uri.getAuthority();
            return allowedOrigins.contains(refererOrigin);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
