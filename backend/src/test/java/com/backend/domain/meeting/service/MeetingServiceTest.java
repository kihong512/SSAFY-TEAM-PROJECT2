package com.backend.domain.meeting.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.meeting.dto.request.CreateRequest;
import com.backend.domain.meeting.dto.request.MeetingPatchRequest;
import com.backend.domain.meeting.dto.response.CreateResponse;
import com.backend.domain.meeting.dto.response.MeetingSummary;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.domain.meeting.entity.MeetingRole;
import com.backend.domain.meeting.repository.MeetingMemberRepository;
import com.backend.domain.meeting.repository.MeetingRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.fixture.DomainFixtures;
import java.util.Optional;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.Mock;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import com.backend.global.ssafy.SsafyApiClient;
import java.util.List;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MeetingServiceTest {

    @Mock
    private MeetingRepository meetingRepository;

    @Mock
    private MeetingMemberRepository meetingMemberRepository;

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private UserQueryService userQueryService;

    @Mock
    private SsafyApiClient ssafyApiClient;

    @Mock
    private com.backend.global.ssafy.SsafyProperties ssafyProperties;

    @InjectMocks
    private MeetingService meetingService;

    @Test
    void 모임을_생성할_때_공용계좌와_owner를_함께_저장한다() {
        // 준비: 모임장 사용자와 인증된 공용 계좌를 만든다.
        User owner = DomainFixtures.user(1L);
        Account meetingAccount = DomainFixtures.account(10L, owner);
        Meeting savedMeeting = DomainFixtures.meeting(100L, meetingAccount);
        CreateRequest request = new CreateRequest("봄 모임", "설명", null, 30_000L, 15, 3.5);

        when(userQueryService.getByIdOrThrow(1L)).thenReturn(owner);
        when(ssafyProperties.defaultAccountTypeId()).thenReturn("001");
        when(ssafyApiClient.createDemandDepositAccount(any(), any())).thenReturn(meetingAccount.getAccountNo());
        when(ssafyApiClient.inquireDemandDepositAccountList(any())).thenReturn(List.of(
                new SsafyApiClient.DemandDepositAccountItem(
                        meetingAccount.getAccountNo(), "004", "국민은행", "테스트 계좌",  1_000_000L, "20991231"
                )
        ));
        when(accountRepository.save(any())).thenReturn(meetingAccount);
        when(meetingRepository.save(any(Meeting.class))).thenReturn(savedMeeting);

        // 실행: 모임 생성 서비스를 호출한다.
        CreateResponse response = meetingService.createMeeting(1L, request);

        // 검증: 모임 ID가 반환되고 OWNER 멤버가 함께 저장되어야 한다.
        assertThat(response.meetingId()).isEqualTo(100L);
        assertThat(response.inviteCode()).isEqualTo(savedMeeting.getInviteCode());

        ArgumentCaptor<MeetingMember> meetingMemberCaptor = ArgumentCaptor.forClass(MeetingMember.class);
        verify(meetingMemberRepository).save(meetingMemberCaptor.capture());
        assertThat(meetingMemberCaptor.getValue().getRole()).isEqualTo(MeetingRole.OWNER);
    }

    @Test
    void 계좌목록조회_결과에_생성한_계좌가_없으면_예외가_발생한다() {
        // 준비: 계좌는 생성되었으나 목록 조회 시 나타나지 않는 시나리오
        User owner = DomainFixtures.user(1L);
        CreateRequest request = new CreateRequest("봄 모임", "설명", null, 30_000L, 15, 3.5);

        when(userQueryService.getByIdOrThrow(1L)).thenReturn(owner);
        when(ssafyProperties.defaultAccountTypeId()).thenReturn("001");
        when(ssafyApiClient.createDemandDepositAccount(any(), any())).thenReturn("999900001111");
        when(ssafyApiClient.inquireDemandDepositAccountList(any())).thenReturn(List.of());

        // 실행 + 검증: ACCOUNT_NOT_FOUND 예외 발생 확인
        assertThatThrownBy(() -> meetingService.createMeeting(1L, request))
                .isInstanceOf(BusinessException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.ACCOUNT_NOT_FOUND);
    }

    @Test
    void 일반_멤버는_모임을_수정할수없다() {
        // 준비: 호출 사용자를 OWNER가 아닌 MEMBER로 설정한다.
        User memberUser = DomainFixtures.user(1L);
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember membership = DomainFixtures.meetingMember(1000L, meeting, memberUser, MeetingRole.MEMBER);
        MeetingPatchRequest request = new MeetingPatchRequest("수정 이름", "설명", null, 40_000L, 20, 4.0, 10L);

        when(meetingMemberRepository.findByMeetingMeetingIdAndUserUserIdAndStatus(100L, 1L, "ACTIVE"))
                .thenReturn(Optional.of(membership));

        // 실행 + 검증: OWNER 권한 부족 예외가 발생해야 한다.
        assertThatThrownBy(() -> meetingService.patchMeeting(1L, 100L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.NOT_MEETING_OWNER);
    }

    @Test
    void 모임을_삭제하면_soft_delete와_계좌_연결해제가_함께_적용된다() {
        // 준비: OWNER 권한을 가진 멤버십과 공용 계좌가 연결된 모임을 준비한다.
        User owner = DomainFixtures.user(1L);
        Account meetingAccount = DomainFixtures.account(10L, owner);
        Meeting meeting = DomainFixtures.meeting(100L, meetingAccount);
        MeetingMember membership = DomainFixtures.meetingMember(1000L, meeting, owner, MeetingRole.OWNER);

        when(meetingMemberRepository.findByMeetingMeetingIdAndUserUserIdAndStatus(100L, 1L, "ACTIVE"))
                .thenReturn(Optional.of(membership));

        // 실행: 모임 삭제를 수행한다.
        meetingService.deleteMeeting(1L, 100L);

        // 검증: 상태는 DELETED가 되고 공용 계좌 연결이 제거되어야 한다.
        assertThat(meeting.getStatus()).isEqualTo("DELETED");
        assertThat(meeting.getMeetingAccount()).isNull();
    }
    @Test
    void 최근_거래일_정렬이면_모임_목록을_최신_거래순으로_반환한다() {
        User user = DomainFixtures.user(1L);

        Account recentAccount = DomainFixtures.account(10L, user);
        ReflectionTestUtils.setField(recentAccount, "lastTransactionDate", "20260328");
        Meeting recentMeeting = DomainFixtures.meeting(100L, recentAccount);
        MeetingMember recentMember = DomainFixtures.meetingMember(1000L, recentMeeting, user, MeetingRole.OWNER);

        Account olderAccount = DomainFixtures.account(11L, user);
        ReflectionTestUtils.setField(olderAccount, "lastTransactionDate", "20260320");
        Meeting olderMeeting = DomainFixtures.meeting(101L, olderAccount);
        MeetingMember olderMember = DomainFixtures.meetingMember(1001L, olderMeeting, user, MeetingRole.MEMBER);

        when(meetingMemberRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(1L, "ACTIVE"))
                .thenReturn(List.of(olderMember, recentMember));
        when(meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(100L, "ACTIVE"))
                .thenReturn(List.of(recentMember));
        when(meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(101L, "ACTIVE"))
                .thenReturn(List.of(olderMember));

        List<MeetingSummary> response = meetingService.getMyMeetings(1L, 10, "latestTransaction");

        assertThat(response)
                .extracting(MeetingSummary::meetingId)
                .containsExactly(100L, 101L);
    }
}
