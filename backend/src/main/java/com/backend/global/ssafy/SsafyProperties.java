package com.backend.global.ssafy;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.ssafy")
public record SsafyProperties(
        String baseUrl,
        String apiKey,
        String defaultAccountTypeId
) {
}
