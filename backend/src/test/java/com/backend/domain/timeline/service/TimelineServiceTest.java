package com.backend.domain.timeline.service;

import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.domain.meeting.entity.MeetingRole;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.timeline.dto.request.PostForm;
import com.backend.domain.timeline.dto.response.PostIdResponse;
import com.backend.domain.timeline.entity.PostImage;
import com.backend.domain.timeline.entity.TimelinePost;
import com.backend.domain.timeline.repository.PostImageRepository;
import com.backend.domain.timeline.repository.TimelineCommentRepository;
import com.backend.domain.timeline.repository.TimelinePostRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.storage.ImageStorageService;
import com.backend.support.fixture.DomainFixtures;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.Mock;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TimelineServiceTest {

    @Mock
    private TimelinePostRepository timelinePostRepository;

    @Mock
    private PostImageRepository postImageRepository;

    @Mock
    private TimelineCommentRepository timelineCommentRepository;

    @Mock
    private MeetingService meetingService;

    @Mock
    private UserQueryService userQueryService;

    @Mock
    private ImageStorageService imageStorageService;

    @InjectMocks
    private TimelineService timelineService;

    @Test
    void 게시물을_작성하면_저장된_이미지_url이_함께_기록된다() {
        // 준비: 게시물 작성 폼과 업로드 결과 URL 목록을 만든다.
        User author = DomainFixtures.user(1L);
        Meeting meeting = DomainFixtures.meeting(100L, null);
        PostForm form = postForm("봄 소풍", "게시물 내용");
        form.setImages(List.of(
                new MockMultipartFile("images", "one.jpg", "image/jpeg", "one".getBytes()),
                new MockMultipartFile("images", "two.jpg", "image/jpeg", "two".getBytes())
        ));

        when(meetingService.ensureActiveMember(1L, 100L)).thenReturn(meeting);
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(author);
        when(timelinePostRepository.save(any(TimelinePost.class))).thenAnswer(invocation -> {
            TimelinePost post = invocation.getArgument(0);
            ReflectionTestUtils.setField(post, "postId", 300L);
            return post;
        });
        when(imageStorageService.store(100L, 300L, form.getImages()))
                .thenReturn(List.of("/api/v1/images/100/300/one.jpg", "/api/v1/images/100/300/two.jpg"));

        // 실행: 게시물 작성을 수행한다.
        PostIdResponse response = timelineService.createPost(1L, 100L, form);

        // 검증: 게시물 ID가 반환되고 이미지 저장 레코드가 생성되어야 한다.
        assertThat(response.postId()).isEqualTo(300L);
        verify(postImageRepository, times(2)).save(any(PostImage.class));
    }

    @Test
    void 드래프트_게시물을_수정하면_published로_전환되고_이미지가_교체된다() {
        // 준비: 카드 결제로 생성된 드래프트 게시물과 새 이미지 목록을 만든다.
        User author = DomainFixtures.user(1L);
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember membership = DomainFixtures.meetingMember(1000L, meeting, author, MeetingRole.MEMBER);
        TimelinePost draftPost = DomainFixtures.draftPost(300L, meeting, author);
        PostForm form = postForm("발행 제목", "발행 내용");
        form.setImages(List.of(new MockMultipartFile("images", "new.jpg", "image/jpeg", "new".getBytes())));

        when(meetingService.getMembership(1L, 100L)).thenReturn(membership);
        when(timelinePostRepository.findByPostIdAndMeetingMeetingId(300L, 100L)).thenReturn(Optional.of(draftPost));
        when(postImageRepository.findAllByPostPostIdOrderBySortOrderAsc(300L))
                .thenReturn(List.of(PostImage.create(draftPost, "/api/v1/images/100/300/old.jpg", 0)));
        when(imageStorageService.store(100L, 300L, form.getImages()))
                .thenReturn(List.of("/api/v1/images/100/300/new.jpg"));

        // 실행: 드래프트 게시물을 발행 상태로 수정한다.
        timelineService.updatePost(1L, 100L, 300L, form);

        // 검증: 게시물은 PUBLISHED가 되고 기존 이미지가 교체되어야 한다.
        assertThat(draftPost.getStatus().name()).isEqualTo("PUBLISHED");
        verify(imageStorageService).deleteAll(List.of("/api/v1/images/100/300/old.jpg"));
        verify(postImageRepository).deleteAllByPostPostId(300L);
    }

    @Test
    void 드래프트_게시물에는_댓글을_추가할수없다() {
        // 준비: 댓글 작성 대상 게시물을 DRAFT 상태로 둔다.
        User author = DomainFixtures.user(1L);
        Meeting meeting = DomainFixtures.meeting(100L, null);
        TimelinePost draftPost = DomainFixtures.draftPost(300L, meeting, author);

        when(meetingService.ensureActiveMember(1L, 100L)).thenReturn(meeting);
        when(timelinePostRepository.findByPostIdAndMeetingMeetingId(300L, 100L)).thenReturn(Optional.of(draftPost));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(author);

        // 실행 + 검증: DRAFT 댓글 금지 예외가 발생해야 한다.
        assertThatThrownBy(() -> timelineService.addComment(1L, 100L, 300L, "댓글"))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.DRAFT_COMMENT_NOT_ALLOWED);
    }

    @Test
    void 같은_모임의_일반멤버도_타인의_게시물을_수정할수있다() {
        // 준비: 게시물 작성자와 수정 요청 사용자를 다르게 두되 같은 모임 ACTIVE 멤버로 둔다.
        User author = DomainFixtures.user(1L);
        User editor = DomainFixtures.user(2L);
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember membership = DomainFixtures.meetingMember(1000L, meeting, editor, MeetingRole.MEMBER);
        TimelinePost post = DomainFixtures.publishedPost(300L, meeting, author);
        PostForm form = postForm("수정 제목", "수정 내용");

        when(meetingService.getMembership(2L, 100L)).thenReturn(membership);
        when(timelinePostRepository.findByPostIdAndMeetingMeetingId(300L, 100L)).thenReturn(Optional.of(post));

        // 실행: 같은 모임 멤버가 타인의 게시물을 수정한다.
        timelineService.updatePost(2L, 100L, 300L, form);

        // 검증: 게시물 내용이 요청값으로 반영되어야 한다.
        assertThat(post.getTitle()).isEqualTo("수정 제목");
        assertThat(post.getContent()).isEqualTo("수정 내용");
    }

    @Test
    void 같은_모임의_일반멤버도_타인의_게시물을_삭제할수있다() {
        // 준비: 삭제 요청 사용자를 같은 모임 ACTIVE 멤버로 둔다.
        User author = DomainFixtures.user(1L);
        User deleter = DomainFixtures.user(2L);
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember membership = DomainFixtures.meetingMember(1000L, meeting, deleter, MeetingRole.MEMBER);
        TimelinePost post = DomainFixtures.publishedPost(300L, meeting, author);

        when(meetingService.getMembership(2L, 100L)).thenReturn(membership);
        when(timelinePostRepository.findByPostIdAndMeetingMeetingId(300L, 100L)).thenReturn(Optional.of(post));
        when(postImageRepository.findAllByPostPostIdOrderBySortOrderAsc(300L))
                .thenReturn(List.of(PostImage.create(post, "/api/v1/images/100/300/old.jpg", 0)));
        when(timelineCommentRepository.findAllByPostPostIdOrderByCreatedAtAsc(300L)).thenReturn(List.of());

        // 실행: 같은 모임 멤버가 타인의 게시물을 삭제한다.
        timelineService.deletePost(2L, 100L, 300L);

        // 검증: 이미지와 댓글 정리 후 게시물이 삭제되어야 한다.
        verify(imageStorageService).deleteAll(List.of("/api/v1/images/100/300/old.jpg"));
        verify(postImageRepository).deleteAllByPostPostId(300L);
        verify(timelinePostRepository).delete(post);
    }

    @Test
    void 모임_비멤버는_타임라인_게시물을_수정할수없다() {
        // 준비: 권한 확인 단계에서 비멤버 예외가 발생하도록 둔다.
        PostForm form = postForm("수정 제목", "수정 내용");

        when(meetingService.getMembership(2L, 100L))
                .thenThrow(new BusinessException(ErrorCode.NOT_MEETING_MEMBER));

        // 실행 + 검증: ACTIVE 멤버가 아니면 수정할 수 없어야 한다.
        assertThatThrownBy(() -> timelineService.updatePost(2L, 100L, 300L, form))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.NOT_MEETING_MEMBER);
    }

    @Test
    void 상점_결제_초안은_하드코딩된_장소_정보로_생성된다() {
        User author = DomainFixtures.user(1L);
        Meeting meeting = DomainFixtures.meeting(100L, null);

        when(timelinePostRepository.findByMeetingMeetingIdAndTransactionUniqueNo(100L, "TX-CGV"))
                .thenReturn(Optional.empty());
        when(timelinePostRepository.save(any(TimelinePost.class))).thenAnswer(invocation -> invocation.getArgument(0));

        TimelinePost draftPost = timelineService.createDraftFromMerchantTransfer(
                meeting,
                author,
                "TX-CGV",
                15_000L,
                "CGV",
                "0019119232780315"
        );

        assertThat(draftPost.getTitle()).isEqualTo("\u0043\u0047\u0056\u0020\uB300\uC804\uD0C4\uBC29");
        assertThat(draftPost.getRoadAddress()).isEqualTo("\uB300\uC804\u0020\uC11C\uAD6C\u0020\uBB38\uC815\uB85C\u0020\u0038\u0035");
        assertThat(draftPost.getAddress()).isEqualTo("\uB300\uC804\u0020\uC11C\uAD6C\u0020\uBB38\uC815\uB85C\u0020\u0038\u0035");
        assertThat(draftPost.getLatitude()).isEqualTo(36.3470384080283);
        assertThat(draftPost.getLongitude()).isEqualTo(127.388833434095);
    }

    private PostForm postForm(String title, String content) {
        PostForm form = new PostForm();
        form.setTitle(title);
        form.setRoadAddress("서울 강남구");
        form.setDate("2026-03-16");
        form.setTime("12:00:00");
        form.setContent(content);
        form.setSpentAmount(15_000L);
        form.setLatitude(37.5);
        form.setLongitude(127.0);
        form.setAddress("서울 강남구 테헤란로");
        form.setHashtags(List.of("회식", "#추억"));
        return form;
    }
}
