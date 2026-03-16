package com.backend.domain.timeline.dto.request;

import jakarta.validation.constraints.NotBlank;

public record CommentRequest(@NotBlank String content) {
}
