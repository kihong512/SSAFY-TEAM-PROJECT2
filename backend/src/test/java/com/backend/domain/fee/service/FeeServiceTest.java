package com.backend.domain.fee.service;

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
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.fixture.DomainFixtures;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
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
        com.backend.domain.fee.dto.request.SettlementRequest request = new com.backend.domain.fee.dto.request.SettlementRequest(
                20_000L,
                "저녁 정산",
                "EQUAL",
                List.of(2L, 3L),
                null,
                null
        );

        when(meetingService.getMembership(1L, 100L)).thenReturn(owner);
        when(meetingMemberRepository.findById(2L)).thenReturn(Optional.of(memberA));
        when(meetingMemberRepository.findById(3L)).thenReturn(Optional.of(memberB));
        when(feeEventRepository.save(any(FeeEvent.class))).thenReturn(savedEvent);

        // 실행: 정산 생성을 수행한다.
        com.backend.domain.fee.dto.response.SettlementResponse response = feeService.createSettlement(1L, 100L, request);

        // 검증: 정산 이벤트가 생성되고 두 멤버에게 균등 분배되어야 한다.
        assertThat(response.feeEventId()).isEqualTo(300L);
        assertThat(response.memberFees()).hasSize(2);
        assertThat(response.memberFees()).extracting(com.backend.domain.fee.dto.response.MemberAmount::amount).containsExactlyInAnyOrder(10_000L, 10_000L);
        verify(memberFeeRepository, times(2)).save(any(MemberFee.class));
        verify(notificationService).sendBulk(any(), any(), any(), any(), any());
    }

    @Test
    void 일반멤버는_정산을_생성할수없다() {
        // 준비: 호출 사용자의 역할을 MEMBER로 둔다.
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember member = DomainFixtures.meetingMember(1L, meeting, DomainFixtures.user(1L), MeetingRole.MEMBER);
        com.backend.domain.fee.dto.request.SettlementRequest request = new com.backend.domain.fee.dto.request.SettlementRequest(20_000L, "저녁 정산", "EQUAL", List.of(2L), null, null);

        when(meetingService.getMembership(1L, 100L)).thenReturn(member);

        // 실행 + 검증: OWNER 권한 부족 예외가 발생해야 한다.
        assertThatThrownBy(() -> feeService.createSettlement(1L, 100L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.NOT_MEETING_OWNER);
    }

    @Test
    void 특정멤버의_정산을_완료처리하면_paid상태와_알림이_반영된다() {
        // 준비: OWNER와 납부 대상 멤버 정산 정보를 구성한다.
        Meeting meeting = DomainFixtures.meeting(100L, null);
        MeetingMember owner = DomainFixtures.meetingMember(1L, meeting, DomainFixtures.user(1L), MeetingRole.OWNER);
        MeetingMember target = DomainFixtures.meetingMember(2L, meeting, DomainFixtures.user(2L), MeetingRole.MEMBER);
        MemberFee memberFee = DomainFixtures.memberFee(10L, DomainFixtures.feeEvent(200L, meeting, FeeType.EQUAL), target, 10_000L);
        ReflectionTestUtils.setField(memberFee, "status", FeeStatus.PROCESSING);

        when(meetingService.getMembership(1L, 100L)).thenReturn(owner);
        when(memberFeeRepository.findByFeeEventFeeEventIdAndMeetingMemberUserUserId(200L, 2L)).thenReturn(Optional.of(memberFee));
        when(memberFeeRepository.markAsProcessing(10L)).thenReturn(1);

        // 실행: 대상 멤버 정산을 완료 처리한다.
        feeService.completeMember(1L, 100L, 200L, 2L);

        // 검증: 멤버 정산 상태가 PAID로 바뀌고 모임장에게 알림이 가야 한다.
        assertThat(memberFee.getStatus()).isEqualTo(FeeStatus.PAID);
        verify(notificationService).send(1L, "DUES_PAID", "회비 납부 완료", "사용자2님이 회비를 납부했습니다.", "/meeting/100/dues");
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

    @Disabled("TODO: 실제 회비 납부 API와 SSAFY 이체 흐름이 아직 구현되지 않았습니다.")
    @Test
    void 실제_회비납부는_ssafy_이체후_member_fee를_paid로_완료해야한다() {
    }

    @Disabled("TODO: 월 정기 회비 생성 스케줄러가 아직 구현되지 않았습니다.")
    @Test
    void 매월_정기회비_스케줄은_regular_fee_event를_자동생성해야한다() {
    }
}
