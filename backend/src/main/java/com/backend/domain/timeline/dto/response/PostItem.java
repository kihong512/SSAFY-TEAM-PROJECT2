package com.backend.domain.timeline.dto.response;

import com.backend.domain.timeline.entity.PostImage;
import com.backend.domain.timeline.entity.TimelineComment;
import com.backend.domain.timeline.entity.TimelinePost;

import java.time.LocalDateTime;
import java.util.List;

public record PostItem(
        Long postId,
        Long authorId,
        String authorName,
        String title,
        String status,
        LocalDateTime createdAt,
        LocalDateTime postDate,
        List<String> hashtags,
        String roadAddress,
        String address,
        String content,
        Long spentAmount,
        Double latitude,
        Double longitude,
        String transactionUniqueNo,
        List<String> images,
        List<CommentItem> comments
) {
    public static PostItem from(TimelinePost post, List<PostImage> images, List<TimelineComment> comments) {
        return new PostItem(
                post.getPostId(),
                post.getAuthor().getUserId(),
                post.getAuthor().getName(),
                post.getTitle(),
                post.getStatus().name(),
                post.getCreatedAt(),
                post.getPostDate(),
                post.getHashtags().stream().toList(),
                post.getRoadAddress(),
                post.getAddress(),
                post.getContent(),
                post.getSpentAmount(),
                post.getLatitude(),
                post.getLongitude(),
                post.getTransactionUniqueNo(),
                images.stream().map(PostImage::getImageUrl).toList(),
                comments.stream().map(CommentItem::from).toList()
        );
    }
}
