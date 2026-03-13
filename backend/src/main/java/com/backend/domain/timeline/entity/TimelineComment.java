package com.backend.domain.timeline.entity;

import com.backend.domain.user.entity.User;
import com.backend.global.entity.BaseTimeEntity;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "timeline_comment")
public class TimelineComment extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long commentId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "post_id", nullable = false)
    private TimelinePost post;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Builder
    private TimelineComment(TimelinePost post, User author, String content) {
        // AGENTS.md 6.1 원칙 준수: DRAFT 게시글에는 댓글 불가
        if (post.getStatus() == PostStatus.DRAFT) {
            throw new BusinessException(ErrorCode.DRAFT_COMMENT_NOT_ALLOWED);
        }
        this.post = post;
        this.author = author;
        this.content = content;
    }

    public static TimelineComment create(TimelinePost post, User author, String content) {
        return TimelineComment.builder()
                .post(post)
                .author(author)
                .content(content)
                .build();
    }

    public void updateContent(String content) {
        this.content = content;
    }
}
