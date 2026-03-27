package com.backend.domain.timeline.service;

import com.backend.domain.account.support.MerchantTransferPresetResolver;
import com.backend.domain.account.support.MerchantTransferPresetResolver.MerchantTransferPreset;
import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.domain.meeting.entity.MeetingRole;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.timeline.dto.request.PostForm;
import com.backend.domain.timeline.dto.response.CommentItem;
import com.backend.domain.timeline.dto.response.PostIdResponse;
import com.backend.domain.timeline.dto.response.PostItem;
import com.backend.domain.timeline.entity.PostImage;
import com.backend.domain.timeline.entity.PostStatus;
import com.backend.domain.timeline.entity.TimelineComment;
import com.backend.domain.timeline.entity.TimelinePost;
import com.backend.domain.timeline.repository.PostImageRepository;
import com.backend.domain.timeline.repository.TimelineCommentRepository;
import com.backend.domain.timeline.repository.TimelinePostRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.storage.ImageStorageService;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TimelineService {

    private final TimelinePostRepository timelinePostRepository;
    private final PostImageRepository postImageRepository;
    private final TimelineCommentRepository timelineCommentRepository;
    private final MeetingService meetingService;
    private final UserQueryService userQueryService;
    private final ImageStorageService imageStorageService;

    public List<PostItem> getPosts(Long userId, Long meetingId, String startDate, String endDate, List<String> hashtags) {
        meetingService.ensureActiveMember(userId, meetingId);
        LocalDateTime startAt = startDate != null ? LocalDate.parse(startDate).atStartOfDay() : null;
        LocalDateTime endAt = endDate != null ? LocalDate.parse(endDate).atTime(LocalTime.MAX) : null;
        return timelinePostRepository.searchPosts(meetingId, startAt, endAt)
                .stream()
                .filter(post -> hashtags == null || hashtags.isEmpty() || post.getHashtags().containsAll(hashtags))
                .map(post -> PostItem.from(
                        post,
                        postImageRepository.findAllByPostPostIdOrderBySortOrderAsc(post.getPostId()),
                        timelineCommentRepository.findAllByPostPostIdOrderByCreatedAtAsc(post.getPostId())
                ))
                .toList();
    }

    @Transactional
    public PostIdResponse createPost(Long userId, Long meetingId, PostForm form) {
        Meeting meeting = meetingService.ensureActiveMember(userId, meetingId);
        User user = userQueryService.getByIdOrThrow(userId);
        TimelinePost post = timelinePostRepository.save(TimelinePost.createPublished(
                meeting,
                user,
                form.getTitle(),
                form.getContent(),
                parseDateTime(form.getDate(), form.getTime()),
                form.getRoadAddress(),
                form.getSpentAmount(),
                form.getLatitude(),
                form.getLongitude(),
                form.getAddress(),
                normalizeHashtags(form.getHashtags())
        ));
        saveImages(post, form.getImages());
        return new PostIdResponse(post.getPostId());
    }

    @Transactional
    public void updatePost(Long userId, Long meetingId, Long postId, PostForm form) {
        MeetingMember member = meetingService.getMembership(userId, meetingId);
        TimelinePost post = timelinePostRepository.findByPostIdAndMeetingMeetingId(postId, meetingId)
                .orElseThrow(() -> new BusinessException(ErrorCode.POST_NOT_FOUND));
        if (!post.getAuthor().getUserId().equals(userId) && member.getRole() != MeetingRole.OWNER) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        if (post.getStatus() == PostStatus.DRAFT) {
            post.publish(
                    form.getTitle(),
                    form.getContent(),
                    parseDateTime(form.getDate(), form.getTime()),
                    form.getRoadAddress(),
                    form.getSpentAmount(),
                    form.getLatitude(),
                    form.getLongitude(),
                    form.getAddress(),
                    normalizeHashtags(form.getHashtags())
            );
        } else {
            post.update(
                    form.getTitle(),
                    form.getContent(),
                    parseDateTime(form.getDate(), form.getTime()),
                    form.getRoadAddress(),
                    form.getSpentAmount(),
                    form.getLatitude(),
                    form.getLongitude(),
                    form.getAddress(),
                    normalizeHashtags(form.getHashtags())
            );
        }
        if (form.getImages() != null) {
            replaceImages(post, form.getImages());
        }
    }

    @Transactional
    public void deletePost(Long userId, Long meetingId, Long postId) {
        MeetingMember member = meetingService.getMembership(userId, meetingId);
        TimelinePost post = timelinePostRepository.findByPostIdAndMeetingMeetingId(postId, meetingId)
                .orElseThrow(() -> new BusinessException(ErrorCode.POST_NOT_FOUND));
        if (!post.getAuthor().getUserId().equals(userId) && member.getRole() != MeetingRole.OWNER) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        List<String> urls = postImageRepository.findAllByPostPostIdOrderBySortOrderAsc(postId)
                .stream()
                .map(PostImage::getImageUrl)
                .toList();
        imageStorageService.deleteAll(urls);
        postImageRepository.deleteAllByPostPostId(postId);
        timelineCommentRepository.deleteAll(timelineCommentRepository.findAllByPostPostIdOrderByCreatedAtAsc(postId));
        timelinePostRepository.delete(post);
    }

    public List<CommentItem> getComments(Long userId, Long meetingId, Long postId) {
        meetingService.ensureActiveMember(userId, meetingId);
        timelinePostRepository.findByPostIdAndMeetingMeetingId(postId, meetingId)
                .orElseThrow(() -> new BusinessException(ErrorCode.POST_NOT_FOUND));
        return timelineCommentRepository.findAllByPostPostIdOrderByCreatedAtAsc(postId)
                .stream()
                .map(CommentItem::from)
                .toList();
    }

    @Transactional
    public void addComment(Long userId, Long meetingId, Long postId, String content) {
        meetingService.ensureActiveMember(userId, meetingId);
        TimelinePost post = timelinePostRepository.findByPostIdAndMeetingMeetingId(postId, meetingId)
                .orElseThrow(() -> new BusinessException(ErrorCode.POST_NOT_FOUND));
        User author = userQueryService.getByIdOrThrow(userId);
        timelineCommentRepository.save(TimelineComment.create(post, author, content));
    }

    @Transactional
    public void updateComment(Long userId, Long meetingId, Long postId, Long commentId, String content) {
        meetingService.ensureActiveMember(userId, meetingId);
        TimelineComment comment = timelineCommentRepository.findByCommentIdAndPostPostId(commentId, postId)
                .orElseThrow(() -> new BusinessException(ErrorCode.COMMENT_NOT_FOUND));
        if (!comment.getAuthor().getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        comment.updateContent(content);
    }

    @Transactional
    public void deleteComment(Long userId, Long meetingId, Long postId, Long commentId) {
        meetingService.ensureActiveMember(userId, meetingId);
        TimelineComment comment = timelineCommentRepository.findByCommentIdAndPostPostId(commentId, postId)
                .orElseThrow(() -> new BusinessException(ErrorCode.COMMENT_NOT_FOUND));
        if (!comment.getAuthor().getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        timelineCommentRepository.delete(comment);
    }

    @Transactional
    public TimelinePost createDraftFromCardPayment(CardPayment payment) {
        return createDraftPostIfAbsent(
                payment.getMeeting(),
                payment.getUserCard().getUser(),
                payment.getTransactionUniqueNo(),
                payment.getPaymentBalance(),
                payment.getMerchantName()
        );
    }

    @Transactional
    public TimelinePost createDraftFromMerchantTransfer(
            Meeting meeting,
            User author,
            String transactionUniqueNo,
            Long spentAmount,
            String merchantName,
            String depositAccountNo
    ) {
        MerchantTransferPreset preset = MerchantTransferPresetResolver.resolvePreset(depositAccountNo, merchantName);
        return createDraftPostIfAbsent(
                meeting,
                author,
                transactionUniqueNo,
                spentAmount,
                preset.title(),
                preset.roadAddress(),
                preset.address(),
                preset.latitude(),
                preset.longitude()
        );
    }

    private void saveImages(TimelinePost post, List<MultipartFile> images) {
        List<String> urls = imageStorageService.store(post.getMeeting().getMeetingId(), post.getPostId(), images);
        for (int i = 0; i < urls.size(); i++) {
            postImageRepository.save(PostImage.create(post, urls.get(i), i));
        }
    }

    private void replaceImages(TimelinePost post, List<MultipartFile> images) {
        List<String> previousUrls = postImageRepository.findAllByPostPostIdOrderBySortOrderAsc(post.getPostId())
                .stream()
                .map(PostImage::getImageUrl)
                .toList();
        imageStorageService.deleteAll(previousUrls);
        postImageRepository.deleteAllByPostPostId(post.getPostId());
        saveImages(post, images);
    }

    private LocalDateTime parseDateTime(String date, String time) {
        return LocalDate.parse(date).atTime(LocalTime.parse(time));
    }

    private TimelinePost createDraftPostIfAbsent(
            Meeting meeting,
            User author,
            String transactionUniqueNo,
            Long spentAmount,
            String roadAddress
    ) {
        return timelinePostRepository.findByMeetingMeetingIdAndTransactionUniqueNo(meeting.getMeetingId(), transactionUniqueNo)
                .orElseGet(() -> timelinePostRepository.save(TimelinePost.createDraft(
                        meeting,
                        author,
                        transactionUniqueNo,
                        LocalDateTime.now(),
                        spentAmount,
                        roadAddress
                )));
    }

    private TimelinePost createDraftPostIfAbsent(
            Meeting meeting,
            User author,
            String transactionUniqueNo,
            Long spentAmount,
            String title,
            String roadAddress,
            String address,
            Double latitude,
            Double longitude
    ) {
        return timelinePostRepository.findByMeetingMeetingIdAndTransactionUniqueNo(meeting.getMeetingId(), transactionUniqueNo)
                .orElseGet(() -> timelinePostRepository.save(TimelinePost.createDraft(
                        meeting,
                        author,
                        transactionUniqueNo,
                        LocalDateTime.now(),
                        spentAmount,
                        title,
                        roadAddress,
                        address,
                        latitude,
                        longitude
                )));
    }

    private Set<String> normalizeHashtags(List<String> hashtags) {
        if (hashtags == null) {
            return Set.of();
        }
        return hashtags.stream()
                .filter(tag -> tag != null && !tag.isBlank())
                .map(tag -> tag.startsWith("#") ? tag : "#" + tag)
                .collect(Collectors.toCollection(java.util.LinkedHashSet::new));
    }

}
