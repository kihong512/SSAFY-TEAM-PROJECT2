package com.backend.global.ai;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.gms")
public record GmsAiProperties(
        String baseUrl,
        String apiKey,
        String model
) {
}
