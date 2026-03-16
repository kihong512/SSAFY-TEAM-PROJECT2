package com.backend.domain.timeline.dto;

import com.backend.domain.timeline.entity.PostImage;
import com.backend.domain.timeline.entity.TimelineComment;
import com.backend.domain.timeline.entity.TimelinePost;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

public final class TimelineDto {

    private TimelineDto() {
    }

    @Getter
    @Setter
    public static class PostForm {
        @NotBlank
        private String title;
        @NotBlank
        private String roadAddress;
        @NotBlank
        private String date;
        @NotBlank
        private String time;
        private String content;
        private Long spentAmount;
        private Double latitude;
        private Double longitude;
        private String address;
        private List<String> hashtags;
        private List<MultipartFile> images;
    }

    public record CommentRequest(@NotBlank String content) {
    }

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

    public record PostIdResponse(Long postId) {
    }
}
