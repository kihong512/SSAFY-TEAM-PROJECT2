package com.backend.domain.timeline.entity;

import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.user.entity.User;
import com.backend.global.entity.BaseTimeEntity;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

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
    private PostStatus status;

    private LocalDateTime postDate;

    @Column(length = 255)
    private String roadAddress;

    private Long spentAmount;

    private Double latitude;
    private Double longitude;
    private String address;

    @Column(length = 50)
    private String transactionUniqueNo;

    @ElementCollection
    @CollectionTable(name = "timeline_hashtag", joinColumns = @JoinColumn(name = "post_id"))
    @Column(name = "hashtag", nullable = false, length = 50)
    private Set<String> hashtags = new LinkedHashSet<>();

    @Builder
    private TimelinePost(
            Meeting meeting,
            User author,
            String title,
            String content,
            PostStatus status,
            LocalDateTime postDate,
            String roadAddress,
            Long spentAmount,
            Double latitude,
            Double longitude,
            String address,
            String transactionUniqueNo,
            Set<String> hashtags
    ) {
        this.meeting = meeting;
        this.author = author;
        this.title = title;
        this.content = content;
        this.status = status != null ? status : PostStatus.DRAFT;
        this.postDate = postDate != null ? postDate : LocalDateTime.now();
        this.roadAddress = roadAddress;
        this.spentAmount = spentAmount;
        this.latitude = latitude;
        this.longitude = longitude;
        this.address = address;
        this.transactionUniqueNo = transactionUniqueNo;
        if (hashtags != null) {
            this.hashtags = new LinkedHashSet<>(hashtags);
        }
    }

    public static TimelinePost createDraft(
            Meeting meeting,
            User author,
            String transactionUniqueNo,
            LocalDateTime postDate,
            Long spentAmount,
            String roadAddress
    ) {
        return createDraft(
                meeting,
                author,
                transactionUniqueNo,
                postDate,
                spentAmount,
                null,
                roadAddress,
                null,
                null,
                null
        );
    }

    public static TimelinePost createDraft(
            Meeting meeting,
            User author,
            String transactionUniqueNo,
            LocalDateTime postDate,
            Long spentAmount,
            String title,
            String roadAddress,
            String address,
            Double latitude,
            Double longitude
    ) {
        return TimelinePost.builder()
                .meeting(meeting)
                .author(author)
                .transactionUniqueNo(transactionUniqueNo)
                .postDate(postDate)
                .spentAmount(spentAmount)
                .title(title)
                .roadAddress(roadAddress)
                .address(address)
                .latitude(latitude)
                .longitude(longitude)
                .status(PostStatus.DRAFT)
                .build();
    }

    public static TimelinePost createPublished(
            Meeting meeting,
            User author,
            String title,
            String content,
            LocalDateTime postDate,
            String roadAddress,
            Long spentAmount,
            Double latitude,
            Double longitude,
            String address,
            Set<String> hashtags
    ) {
        return TimelinePost.builder()
                .meeting(meeting)
                .author(author)
                .title(title)
                .content(content)
                .postDate(postDate)
                .roadAddress(roadAddress)
                .spentAmount(spentAmount)
                .latitude(latitude)
                .longitude(longitude)
                .address(address)
                .hashtags(hashtags)
                .status(PostStatus.PUBLISHED)
                .build();
    }

    public void publish(
            String title,
            String content,
            LocalDateTime postDate,
            String roadAddress,
            Long spentAmount,
            Double latitude,
            Double longitude,
            String address,
            Set<String> hashtags
    ) {
        if (this.status != PostStatus.DRAFT) {
            throw new BusinessException(ErrorCode.ALREADY_PUBLISHED);
        }
        if (title == null || title.isBlank() || content == null || content.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "제목과 내용은 필수입니다.");
        }
        this.title = title;
        this.content = content;
        this.postDate = postDate != null ? postDate : LocalDateTime.now();
        this.roadAddress = roadAddress;
        this.spentAmount = spentAmount;
        this.latitude = latitude;
        this.longitude = longitude;
        this.address = address;
        replaceHashtags(hashtags);
        this.status = PostStatus.PUBLISHED;
    }

    public void update(
            String title,
            String content,
            LocalDateTime postDate,
            String roadAddress,
            Long spentAmount,
            Double latitude,
            Double longitude,
            String address,
            Set<String> hashtags
    ) {
        this.title = title;
        this.content = content;
        this.postDate = postDate;
        this.roadAddress = roadAddress;
        this.spentAmount = spentAmount;
        this.latitude = latitude;
        this.longitude = longitude;
        this.address = address;
        replaceHashtags(hashtags);
    }

    public void replaceHashtags(Set<String> hashtags) {
        this.hashtags.clear();
        if (hashtags != null) {
            this.hashtags.addAll(hashtags);
        }
    }
}
