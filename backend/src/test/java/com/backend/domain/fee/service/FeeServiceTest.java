package com.backend.domain.fee.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.fee.dto.request.SettlementRequest;
import com.backend.domain.fee.dto.response.MemberAmount;
import com.backend.domain.fee.dto.response.SettlementResponse;
import com.backend.domain.fee.entity.FeeEvent;
import com.backend.domain.fee.entity.FeeStatus;
import com.backend.domain.fee.entity.FeeType;
import com.backend.domain.fee.entity.MemberFee;
import com.backend.domain.fee.repository.FeeEventRepository;
import com.backend.domain.fee.repository.MemberFeeRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.domain.meeting.entity.MeetingRole;
import com.backend.domain.meeting.repository.MeetingMemberRepository;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.domain.user.entity.User;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.fixture.DomainFixtures;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.domain.account.repository.AccountRepository;
import org.junit.jupiter.api.DisplayName;
import org.mockito.ArgumentCaptor;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.any;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FeeServiceTest {

    @Mock
    private FeeEventRepository feeEventRepository;

    @Mock
    private MemberFeeRepository memberFeeRepository;

    @Mock
    private MeetingMemberRepository meetingMemberRepository;

    @Mock
    private MeetingService meetingService;

    @Mock
    private NotificationService notificationService;

    @Mock
    private SsafyApiClient ssafyApiClient;

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private FeeTransactionService feeTransactionService;

    @InjectMocks
    private FeeService feeService;

    @Test
    void 균등정산을_생성하면_멤버별_금액이_올바르게_분배된다() {
        // 준비: OWNER와 정산 대상 멤버 2명을 같은 모임에 둔다.
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember owner = DomainFixtures.meetingMember(1L, meeting, DomainFixtures.user(1L), MeetingRole.OWNER);
        MeetingMember memberA = DomainFixtures.meetingMember(2L, meeting, DomainFixtures.user(2L), MeetingRole.MEMBER);
        MeetingMember memberB = DomainFixtures.meetingMember(3L, meeting, DomainFixtures.user(3L), MeetingRole.MEMBER);
        FeeEvent savedEvent = DomainFixtures.feeEvent(300L, meeting, FeeType.EQUAL);
        SettlementRequest request = new SettlementRequest(
                20_000L,
                "저녁 정산",
                "EQUAL",
                List.of(2L, 3L),
                null,
                null,
                LocalDate.of(2026, 3, 31)
        );

        when(meetingService.getMembership(1L, 100L)).thenReturn(owner);
        when(meetingMemberRepository.findById(2L)).thenReturn(Optional.of(memberA));
        when(meetingMemberRepository.findById(3L)).thenReturn(Optional.of(memberB));
        when(feeEventRepository.save(any(FeeEvent.class))).thenReturn(savedEvent);

        // 실행: 정산 생성을 수행한다.
        SettlementResponse response = feeService.createSettlement(1L, 100L, request);

        // 검증: 정산 이벤트가 생성되고 두 멤버에게 균등 분배되어야 한다.
        assertThat(response.feeEventId()).isEqualTo(300L);
        assertThat(response.memberFees()).hasSize(2);
        assertThat(response.memberFees()).extracting(MemberAmount::amount).containsExactlyInAnyOrder(10_000L, 10_000L);
        verify(memberFeeRepository, times(2)).save(any(MemberFee.class));
        verify(notificationService).sendBulk(any(), any(), any(), any(), any());
    }

    @Test
    void 구제정산을_생성하면_구제멤버도_정산대상에_남고_구제상태로_저장된다() {
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember owner = DomainFixtures.meetingMember(1L, meeting, DomainFixtures.user(1L), MeetingRole.OWNER);
        MeetingMember rescuedMember = DomainFixtures.meetingMember(2L, meeting, DomainFixtures.user(2L), MeetingRole.MEMBER);
        MeetingMember memberA = DomainFixtures.meetingMember(3L, meeting, DomainFixtures.user(3L), MeetingRole.MEMBER);
        MeetingMember memberB = DomainFixtures.meetingMember(4L, meeting, DomainFixtures.user(4L), MeetingRole.MEMBER);
        FeeEvent savedEvent = DomainFixtures.feeEvent(300L, meeting, FeeType.RESCUE);
        SettlementRequest request = new SettlementRequest(
                20_000L,
                "구제 정산",
                "RESCUE",
                List.of(2L, 3L, 4L),
                null,
                List.of(2L),
                LocalDate.of(2026, 3, 31)
        );

        when(meetingService.getMembership(1L, 100L)).thenReturn(owner);
        when(meetingMemberRepository.findById(2L)).thenReturn(Optional.of(rescuedMember));
        when(meetingMemberRepository.findById(3L)).thenReturn(Optional.of(memberA));
        when(meetingMemberRepository.findById(4L)).thenReturn(Optional.of(memberB));
        when(feeEventRepository.save(any(FeeEvent.class))).thenReturn(savedEvent);

        SettlementResponse response = feeService.createSettlement(1L, 100L, request);

        ArgumentCaptor<MemberFee> memberFeeCaptor = ArgumentCaptor.forClass(MemberFee.class);
        ArgumentCaptor<List> notificationTargetsCaptor = ArgumentCaptor.forClass(List.class);

        verify(memberFeeRepository, times(3)).save(memberFeeCaptor.capture());
        verify(notificationService).sendBulk(notificationTargetsCaptor.capture(), any(), any(), any(), any());

        List<MemberFee> savedMemberFees = memberFeeCaptor.getAllValues();
        MemberFee rescuedFee = savedMemberFees.stream()
                .filter(memberFee -> memberFee.getMeetingMember().getMeetingMemberId().equals(2L))
                .findFirst()
                .orElseThrow();

        assertThat(response.memberFees()).hasSize(3);
        assertThat(response.memberFees()).extracting(MemberAmount::amount).containsExactlyInAnyOrder(0L, 10_000L, 10_000L);
        assertThat(rescuedFee.getStatus()).isEqualTo(FeeStatus.RESCUED);
        assertThat(rescuedFee.getAmount()).isZero();
        assertThat(savedMemberFees.stream()
                .filter(memberFee -> memberFee.getStatus() == FeeStatus.PENDING)
                .map(MemberFee::getAmount)
                .toList()).containsExactlyInAnyOrder(10_000L, 10_000L);
        assertThat(notificationTargetsCaptor.getValue()).containsExactlyInAnyOrder(3L, 4L);
    }

    @Test
    void 일반멤버는_정산을_생성할수없다() {
        // 준비: 호출 사용자의 역할을 MEMBER로 둔다.
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember member = DomainFixtures.meetingMember(1L, meeting, DomainFixtures.user(1L), MeetingRole.MEMBER);
        SettlementRequest request = new SettlementRequest(20_000L, "저녁 정산", "EQUAL", List.of(2L), null, null, LocalDate.of(2026, 3, 31));

        when(meetingService.getMembership(1L, 100L)).thenReturn(member);

        // 실행 + 검증: OWNER 권한 부족 예외가 발생해야 한다.
        assertThatThrownBy(() -> feeService.createSettlement(1L, 100L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.NOT_MEETING_OWNER);
    }

    @Test
    @DisplayName("특정 멤버의 정산을 완료 처리하면 실제 이체가 호출되고 트랜잭션 서비스가 호출된다.")
    void 특정멤버의_정산을_완료처리하면_실제_이체가_수행되고_상태가_반영된다() {
        // 준비: OWNER와 정산 대상 멤버(및 계좌) 정보를 구성한다.
        Long ownerId = 1L;
        Long memberId = 2L;
        Long meetingId = 100L;
        Long feeEventId = 200L;

        User ownerUser = DomainFixtures.user(ownerId);
        User memberUser = DomainFixtures.user(memberId);
        
        Account ownerAccount = DomainFixtures.account(1L, ownerUser);
        Meeting meeting = DomainFixtures.meeting(meetingId, ownerAccount);
        MeetingMember owner = DomainFixtures.meetingMember(1L, meeting, ownerUser, MeetingRole.OWNER);
        
        Account memberAccount = DomainFixtures.account(2L, memberUser);
        FeeEvent feeEvent = DomainFixtures.feeEvent(feeEventId, meeting, FeeType.EQUAL);
        MemberFee memberFee = DomainFixtures.memberFee(10L, feeEvent, DomainFixtures.meetingMember(2L, meeting, memberUser, MeetingRole.MEMBER), 10_000L);

        when(meetingService.getMembership(ownerId, meetingId)).thenReturn(owner);
        when(memberFeeRepository.findByFeeEventFeeEventIdAndMeetingMemberUserUserId(feeEventId, memberId)).thenReturn(Optional.of(memberFee));
        when(accountRepository.findByAccountNoAndStatus(eq(memberAccount.getAccountNo()), eq("ACTIVE"))).thenReturn(Optional.of(memberAccount));
        when(memberFeeRepository.markAsProcessing(10L)).thenReturn(1);
        when(memberFeeRepository.existsByFeeEventFeeEventIdAndStatus(feeEventId, FeeStatus.PENDING)).thenReturn(true);
        
        SsafyApiClient.TransferResult transferResult = new SsafyApiClient.TransferResult("TX-123", "20240320", "150000", 10000L, 90000L, "테스트");
        when(ssafyApiClient.transfer(anyString(), anyString(), anyString(), anyString(), anyLong(), anyString()))
                .thenReturn(transferResult);

        // 실행: 대상 멤버 정산을 완료 처리한다.
        feeService.completeMember(ownerId, meetingId, feeEventId, memberId, memberAccount.getAccountNo());

        // 검증: SSAFY 이체가 호출되고 상태 업데이트 서비스가 호출되어야 한다.
        verify(ssafyApiClient).transfer(
                eq(memberUser.getUserKey()),
                eq(memberAccount.getAccountNo()),
                eq(ownerAccount.getBankCode()),
                eq(ownerAccount.getAccountNo()),
                eq(10_000L),
                anyString()
        );
        verify(feeTransactionService).saveMemberPaidStatus(
                eq(10L),
                eq(transferResult),
                eq(ownerId),
                eq(meetingId),
                eq(memberAccount.getAccountNo()),
                eq(ownerAccount.getAccountNo()),
                eq(ownerUser.getUserKey()),
                eq(memberUser.getUserKey())
        );
    }

    @Test
    @DisplayName("멤버 본인이 자신의 회비를 직접 납부할 수 있다.")
    void 멤버_본인_납부_테스트() {
        // 준비
        Long meetingId = 1L;
        Long feeEventId = 100L;
        Long memberId = 2L;
        User memberUser = DomainFixtures.user(memberId);
        Meeting meeting = DomainFixtures.meeting(meetingId, null);
        Account memberAccount = DomainFixtures.account(10L, memberUser);
        Account meetingAccount = DomainFixtures.account(20L, DomainFixtures.user(1L));
        ReflectionTestUtils.setField(meeting, "meetingAccount", meetingAccount);
        
        MeetingMember memberMembership = DomainFixtures.meetingMember(20L, meeting, memberUser, MeetingRole.MEMBER);
        MemberFee memberFee = DomainFixtures.memberFee(10L, DomainFixtures.feeEvent(feeEventId, meeting, FeeType.EQUAL), memberMembership, 10_000L);

        when(meetingService.getMembership(memberId, meetingId)).thenReturn(memberMembership);
        when(memberFeeRepository.findByFeeEventFeeEventIdAndMeetingMemberUserUserId(feeEventId, memberId))
                .thenReturn(Optional.of(memberFee));
        when(accountRepository.findByAccountNoAndStatus(eq(memberAccount.getAccountNo()), eq("ACTIVE")))
                .thenReturn(Optional.of(memberAccount));
        when(memberFeeRepository.markAsProcessing(10L)).thenReturn(1);
        when(memberFeeRepository.existsByFeeEventFeeEventIdAndStatus(feeEventId, FeeStatus.PENDING)).thenReturn(true);
        
        SsafyApiClient.TransferResult transferResult = new SsafyApiClient.TransferResult("TX-123", "20240320", "150000", 10000L, 90000L, "테스트");
        when(ssafyApiClient.transfer(anyString(), anyString(), anyString(), anyString(), anyLong(), anyString()))
                .thenReturn(transferResult);

        // 실행
        feeService.completeMember(memberId, meetingId, feeEventId, memberId, memberAccount.getAccountNo());

        // 검증
        verify(ssafyApiClient).transfer(eq(memberUser.getUserKey()), eq(memberAccount.getAccountNo()), anyString(), anyString(), anyLong(), anyString());
        verify(memberFeeRepository).markAsProcessing(10L);
        verify(feeTransactionService).saveMemberPaidStatus(
                eq(10L),
                eq(transferResult),
                eq(1L), // 알림을 받을 모임장 ID
                eq(meetingId),
                eq(memberAccount.getAccountNo()),
                eq(meetingAccount.getAccountNo()),
                anyString(), // 모임장 UserKey
                eq(memberUser.getUserKey()) // 납부 멤버 UserKey
        );
    }

    @Test
    void 연체이자_스케줄은_interest를_누적하고_알림을_보낸다() {
        // 준비: 연체 대상 멤버 정산 1건을 만든다.
        Meeting meeting = DomainFixtures.meeting(100L, null);
        ReflectionTestUtils.setField(meeting, "lateInterestRate", 3.65);
        MeetingMember member = DomainFixtures.meetingMember(2L, meeting, DomainFixtures.user(2L), MeetingRole.MEMBER);
        MemberFee overdueFee = DomainFixtures.memberFee(10L, DomainFixtures.feeEvent(200L, meeting, FeeType.EQUAL), member, 36_500L);

        when(memberFeeRepository.findAllByDueDateBeforeAndStatus(any(), eq(FeeStatus.PENDING))).thenReturn(List.of(overdueFee));

        // 실행: 연체 이자 스케줄 로직을 수행한다.
        feeService.applyOverdueInterest();

        // 검증: 일 단위 이자가 1원 증가하고 연체 알림이 발송되어야 한다.
        assertThat(overdueFee.getInterestAmount()).isEqualTo(4L);
        verify(notificationService).send(2L, "OVERDUE", "회비 연체 알림", "회비 납부 기한이 지났습니다. 빠른 납부 부탁드립니다.", "/meeting/100/dues");
    }

    @Test
    @DisplayName("정산의 마지막 멤버가 납부하면 정산 이벤트가 자동으로 COMPLETED 상태가 된다.")
    void 마지막_멤버_납부_시_정산_이벤트_자동_종료_테스트() {
        // 준비
        Long meetingId = 1L;
        Long feeEventId = 100L;
        Long memberId = 2L;
        User memberUser = DomainFixtures.user(memberId);
        
        Account ownerAccount = DomainFixtures.account(1L, DomainFixtures.user(1L));
        Meeting meeting = DomainFixtures.meeting(meetingId, ownerAccount);
        
        MeetingMember memberMembership = DomainFixtures.meetingMember(20L, meeting, memberUser, MeetingRole.MEMBER);
        FeeEvent feeEvent = DomainFixtures.feeEvent(feeEventId, meeting, FeeType.EQUAL);
        MemberFee memberFee = DomainFixtures.memberFee(10L, feeEvent, memberMembership, 10_000L);

        when(meetingService.getMembership(memberId, meetingId)).thenReturn(memberMembership);
        when(memberFeeRepository.findByFeeEventFeeEventIdAndMeetingMemberUserUserId(feeEventId, memberId)).thenReturn(Optional.of(memberFee));
        when(accountRepository.findByAccountNoAndStatus(anyString(), eq("ACTIVE"))).thenReturn(Optional.of(DomainFixtures.account(10L, memberUser)));
        when(memberFeeRepository.markAsProcessing(10L)).thenReturn(1);
        when(ssafyApiClient.transfer(anyString(), anyString(), anyString(), anyString(), anyLong(), anyString()))
                .thenReturn(new SsafyApiClient.TransferResult("TX-123", "20240320", "150000", 10000L, 90000L, "테스트"));

        // 미납자 조회 시 false 반환 (마지막 멤버임)
        when(memberFeeRepository.existsByFeeEventFeeEventIdAndStatus(feeEventId, FeeStatus.PENDING)).thenReturn(false);
        when(feeEventRepository.findById(feeEventId)).thenReturn(Optional.of(feeEvent));

        // 실행
        feeService.completeMember(memberId, meetingId, feeEventId, memberId, "1234567890");

        // 검증
        assertThat(feeEvent.getStatus()).isEqualTo(com.backend.domain.fee.entity.FeeEventStatus.COMPLETED);
        verify(notificationService).sendBulk(any(), eq("SETTLEMENT"), anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("출금 계좌가 없으면 정산 완료 처리가 불가능하다.")
    void 실제_회비납부는_계좌가_없으면_실패해야한다() {
        // 준비: 계좌가 없는 멤버로 설정한다.
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember owner = DomainFixtures.meetingMember(1L, meeting, DomainFixtures.user(1L), MeetingRole.OWNER);

        when(meetingService.getMembership(1L, 100L)).thenReturn(owner);
        when(memberFeeRepository.findByFeeEventFeeEventIdAndMeetingMemberUserUserId(anyLong(), anyLong()))
                .thenReturn(Optional.of(DomainFixtures.memberFee(10L, DomainFixtures.feeEvent(1L, meeting, FeeType.EQUAL), owner, 10000L)));
        when(accountRepository.findByAccountNoAndStatus(eq("INVALID-ACC"), eq("ACTIVE"))).thenReturn(Optional.empty());

        // 실행 + 검증: ACCOUNT_NOT_FOUND 예외 확인
        assertThatThrownBy(() -> feeService.completeMember(1L, 100L, 1L, 1L, "INVALID-ACC"))
                .isInstanceOf(BusinessException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.ACCOUNT_NOT_FOUND);
    }

    @Disabled("TODO: 월 정기 회비 생성 스케줄러가 아직 구현되지 않았습니다.")
    @Test
    void 매월_정기회비_스케줄은_regular_fee_event를_자동생성해야한다() {
    }
}
