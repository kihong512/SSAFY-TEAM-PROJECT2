package com.backend.domain.timeline.dto.response;

import com.backend.domain.timeline.entity.PostImage;
import com.backend.domain.timeline.entity.TimelineComment;
import com.backend.domain.timeline.entity.TimelinePost;

import java.time.LocalDateTime;
import java.util.List;

public record PostItem(
        Long postId,
        String title,
        String status,
        LocalDateTime createdAt,
        List<String> hashtags,
        String roadAddress,
        String content,
        Long spentAmount,
        List<String> images,
        List<CommentItem> comments
) {
    public static PostItem from(TimelinePost post, List<PostImage> images, List<TimelineComment> comments) {
        return new PostItem(
                post.getPostId(),
                post.getTitle(),
                post.getStatus().name(),
                post.getCreatedAt(),
                post.getHashtags().stream().toList(),
                post.getRoadAddress(),
                post.getContent(),
                post.getSpentAmount(),
                images.stream().map(PostImage::getImageUrl).toList(),
                comments.stream().map(CommentItem::from).toList()
        );
    }
}
