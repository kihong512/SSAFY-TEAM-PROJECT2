package com.backend.domain.timeline.entity;

import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.user.entity.User;
import com.backend.global.entity.BaseTimeEntity;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "timeline_post")
public class TimelinePost extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long postId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_id", nullable = false)
    private Meeting meeting;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(length = 100)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PostStatus status; // DRAFT, PUBLISHED

    private LocalDateTime postDate; // 지불 일시 또는 수동 작성 일시

    private Double latitude;
    private Double longitude;
    private String address;

    @Column(length = 50)
    private String transactionUniqueNo; // 관련 금융 거래 번호 (자동 생성글인 경우 필수)

    @Builder
    private TimelinePost(Meeting meeting, User author, String title, String content, PostStatus status, LocalDateTime postDate, Double latitude, Double longitude, String address, String transactionUniqueNo) {
        this.meeting = meeting;
        this.author = author;
        this.title = title;
        this.content = content;
        this.status = status != null ? status : PostStatus.DRAFT;
        this.postDate = postDate != null ? postDate : LocalDateTime.now();
        this.latitude = latitude;
        this.longitude = longitude;
        this.address = address;
        this.transactionUniqueNo = transactionUniqueNo;
    }

    public static TimelinePost create(Meeting meeting, User author, String transactionUniqueNo, LocalDateTime postDate) {
        return TimelinePost.builder()
                .meeting(meeting)
                .author(author)
                .transactionUniqueNo(transactionUniqueNo)
                .postDate(postDate)
                .status(PostStatus.DRAFT)
                .build();
    }

    // AGENTS.md 4.4 & 6.1 원칙 준수: 상태 전이 메서드
    public void publish(String title, String content) {
        if (this.status != PostStatus.DRAFT) {
            throw new BusinessException(ErrorCode.ALREADY_PUBLISHED);
        }
        if (title == null || title.isBlank() || content == null || content.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "제목과 내용은 필수입니다.");
        }
        this.title = title;
        this.content = content;
        this.status = PostStatus.PUBLISHED;
    }

    public void update(String title, String content, Double latitude, Double longitude, String address) {
        this.title = title;
        this.content = content;
        this.latitude = latitude;
        this.longitude = longitude;
        this.address = address;
    }
}
