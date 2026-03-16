package com.backend.global.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "app.storage")
public record FileStorageProperties(
        String imageDir,
        long maxFileSize,
        List<String> allowedExtensions
) {
}
