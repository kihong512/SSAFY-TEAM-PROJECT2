package com.backend.domain.dashboard.dto.response;

public record TimelineItem(
        Long postId,
        String title,
        String createdAt,
        String imageUrl
) {
}
