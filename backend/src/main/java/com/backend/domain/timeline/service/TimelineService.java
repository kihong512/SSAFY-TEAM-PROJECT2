package com.backend.domain.timeline.service;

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
import java.util.Map;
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

    private static final Map<String, MerchantTransferDraftPreset> MERCHANT_TRANSFER_DRAFT_PRESETS_BY_ACCOUNT_NO = Map.of(
            "0019119232780315",
            new MerchantTransferDraftPreset(
                    "\u0043\u0047\u0056\u0020\uB300\uC804\uD0C4\uBC29",
                    "\uB300\uC804\u0020\uC11C\uAD6C\u0020\uBB38\uC815\uB85C\u0020\u0038\u0035",
                    36.3470384080283,
                    127.388833434095
            ),
            "0010592825080703",
            new MerchantTransferDraftPreset(
                    "\uD30C\uC2A4\uCFE0\uCC0C\u0020\uC720\uC131\uC628\uCC9C\uC5ED\uC810",
                    "\uB300\uC804\u0020\uC720\uC131\uAD6C\u0020\uACC4\uB8E1\uB85C\u0020\u0039\u0032",
                    36.3534744900415,
                    127.34059446686
            ),
            "0015194330678510",
            new MerchantTransferDraftPreset(
                    "\uAE40\uD76C\uC120\uC81C\uC721\uC9DC\uAE00\uC774",
                    "\uB300\uC804\u0020\uC720\uC131\uAD6C\u0020\uB3C4\uC548\uB300\uB85C\u0035\u0038\u0039\uBC88\uAE38\u0020\u0037",
                    36.3527424177288,
                    127.340516189495
            ),
            "0016063852355059",
            new MerchantTransferDraftPreset(
                    "\uB3C4\uC5B4\uC774\uC2A4\uCF00\uC774\uD504\u0020\u004E\u0043\uB300\uC804\uC720\uC131\uC810",
                    "\uB300\uC804\u0020\uC720\uC131\uAD6C\u0020\uACC4\uB8E1\uB85C\u0020\u0031\u0031\u0039",
                    36.3537391187102,
                    127.344039589561
            )
    );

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
        MerchantTransferDraftPreset preset = resolveMerchantTransferDraftPreset(depositAccountNo, merchantName);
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

    private MerchantTransferDraftPreset resolveMerchantTransferDraftPreset(String depositAccountNo, String merchantName) {
        MerchantTransferDraftPreset preset = MERCHANT_TRANSFER_DRAFT_PRESETS_BY_ACCOUNT_NO.get(depositAccountNo);
        if (preset != null) {
            return preset;
        }

        String fallbackName = merchantName == null || merchantName.isBlank() ? "\uC0C1\uC810 \uACB0\uC81C" : merchantName;
        return new MerchantTransferDraftPreset(fallbackName, fallbackName, null, null);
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

    private record MerchantTransferDraftPreset(
            String title,
            String roadAddress,
            Double latitude,
            Double longitude
    ) {
        private String address() {
            return roadAddress;
        }
    }

}
