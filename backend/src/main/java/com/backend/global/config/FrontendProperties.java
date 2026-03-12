package com.backend.global.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@ConfigurationProperties(prefix = "app.frontend")
public record FrontendProperties(
        String baseUrl,
        List<String> allowedOrigins
) {
    public List<String> expandedAllowedOrigins() {
        Set<String> origins = new LinkedHashSet<>();

        if (allowedOrigins == null) {
            return List.of();
        }

        for (String origin : allowedOrigins) {
            if (origin == null || origin.isBlank()) {
                continue;
            }

            origins.add(origin);
            origins.addAll(expandLoopbackAliases(origin));
        }

        return List.copyOf(origins);
    }

    private Set<String> expandLoopbackAliases(String origin) {
        try {
            URI uri = URI.create(origin);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            int port = uri.getPort();

            if (scheme == null || host == null || !isLoopbackHost(host)) {
                return Set.of();
            }

            String portSegment = port >= 0 ? ":" + port : "";
            return Set.of(
                    scheme + "://localhost" + portSegment,
                    scheme + "://127.0.0.1" + portSegment,
                    scheme + "://[::1]" + portSegment
            );
        } catch (IllegalArgumentException exception) {
            return Set.of();
        }
    }

    private boolean isLoopbackHost(String host) {
        return "localhost".equalsIgnoreCase(host)
                || "127.0.0.1".equals(host)
                || "::1".equals(host)
                || "[::1]".equals(host);
    }
}
