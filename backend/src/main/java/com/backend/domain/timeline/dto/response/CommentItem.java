package com.backend.domain.timeline.dto.response;

import com.backend.domain.timeline.entity.TimelineComment;

import java.time.LocalDateTime;

public record CommentItem(
        Long userId,
        String authorName,
        String content,
        LocalDateTime createdAt
) {
    public static CommentItem from(TimelineComment comment) {
        return new CommentItem(
                comment.getAuthor().getUserId(),
                comment.getAuthor().getName(),
                comment.getContent(),
                comment.getCreatedAt()
        );
    }
}
