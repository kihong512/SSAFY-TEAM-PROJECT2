package com.backend.domain.meeting.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.repository.AccountRepository;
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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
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

    @InjectMocks
    private MeetingService meetingService;

    @Test
    void 모임을_생성할_때_공용계좌와_owner를_함께_저장한다() {
        // 준비: 모임장 사용자와 인증된 공용 계좌를 만든다.
        User owner = DomainFixtures.user(1L);
        Account meetingAccount = DomainFixtures.verifiedAccount(10L, owner);
        Meeting savedMeeting = DomainFixtures.meeting(100L, meetingAccount);
        com.backend.domain.meeting.dto.request.CreateRequest request = new com.backend.domain.meeting.dto.request.CreateRequest("봄 모임", "설명", null, 30_000L, 15, 3.5, 10L);

        when(userQueryService.getByIdOrThrow(1L)).thenReturn(owner);
        when(accountRepository.findByAccountIdAndStatus(10L, "ACTIVE")).thenReturn(Optional.of(meetingAccount));
        when(meetingRepository.existsByMeetingAccountAccountIdAndStatus(10L, "ACTIVE")).thenReturn(false);
        when(meetingRepository.save(any(Meeting.class))).thenReturn(savedMeeting);

        // 실행: 모임 생성 서비스를 호출한다.
        com.backend.domain.meeting.dto.response.CreateResponse response = meetingService.createMeeting(1L, request);

        // 검증: 모임 ID가 반환되고 OWNER 멤버가 함께 저장되어야 한다.
        assertThat(response.meetingId()).isEqualTo(100L);
        assertThat(response.inviteCode()).isEqualTo(savedMeeting.getInviteCode());

        ArgumentCaptor<MeetingMember> meetingMemberCaptor = ArgumentCaptor.forClass(MeetingMember.class);
        verify(meetingMemberRepository).save(meetingMemberCaptor.capture());
        assertThat(meetingMemberCaptor.getValue().getRole()).isEqualTo(MeetingRole.OWNER);
    }

    @Test
    void 이미_다른_활성모임에_연결된_계좌는_공용계좌로_사용할수없다() {
        // 준비: 이미 다른 모임에 연결된 계좌라고 가정한다.
        User owner = DomainFixtures.user(1L);
        Account meetingAccount = DomainFixtures.verifiedAccount(10L, owner);
        com.backend.domain.meeting.dto.request.CreateRequest request = new com.backend.domain.meeting.dto.request.CreateRequest("봄 모임", "설명", null, 30_000L, 15, 3.5, 10L);

        when(userQueryService.getByIdOrThrow(1L)).thenReturn(owner);
        when(accountRepository.findByAccountIdAndStatus(10L, "ACTIVE")).thenReturn(Optional.of(meetingAccount));
        when(meetingRepository.existsByMeetingAccountAccountIdAndStatus(10L, "ACTIVE")).thenReturn(true);

        // 실행 + 검증: 계좌 중복 연결 예외가 발생해야 한다.
        assertThatThrownBy(() -> meetingService.createMeeting(1L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.ACCOUNT_ALREADY_LINKED);
    }

    @Test
    void 일반_멤버는_모임을_수정할수없다() {
        // 준비: 호출 사용자를 OWNER가 아닌 MEMBER로 설정한다.
        User memberUser = DomainFixtures.user(1L);
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember membership = DomainFixtures.meetingMember(1000L, meeting, memberUser, MeetingRole.MEMBER);
        com.backend.domain.meeting.dto.request.UpdateRequest request = new com.backend.domain.meeting.dto.request.UpdateRequest("수정 이름", "설명", null, 40_000L, 20, 4.0, 10L);

        when(meetingMemberRepository.findByMeetingMeetingIdAndUserUserIdAndStatus(100L, 1L, "ACTIVE"))
                .thenReturn(Optional.of(membership));

        // 실행 + 검증: OWNER 권한 부족 예외가 발생해야 한다.
        assertThatThrownBy(() -> meetingService.updateMeeting(1L, 100L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.NOT_MEETING_OWNER);
    }

    @Test
    void 모임을_삭제하면_soft_delete와_계좌_연결해제가_함께_적용된다() {
        // 준비: OWNER 권한을 가진 멤버십과 공용 계좌가 연결된 모임을 준비한다.
        User owner = DomainFixtures.user(1L);
        Account meetingAccount = DomainFixtures.verifiedAccount(10L, owner);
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
}
