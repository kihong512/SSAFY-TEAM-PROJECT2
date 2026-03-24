package com.backend.domain.ai.dto.response;

import java.util.List;

public record AiContentResponse(
        String content,
        List<String> hashtags
) {
}
