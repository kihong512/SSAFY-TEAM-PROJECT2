package com.backend.domain.dashboard.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.card.entity.CardProduct;
import com.backend.domain.card.entity.UserCard;
import com.backend.domain.card.repository.CardPaymentRepository;
import com.backend.domain.dashboard.dto.response.DashboardResponse;
import com.backend.domain.dashboard.dto.response.FeeMemberItem;
import com.backend.domain.fee.entity.FeeType;
import com.backend.domain.fee.entity.MemberFee;
import com.backend.domain.fee.repository.MemberFeeRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.domain.meeting.entity.MeetingRole;
import com.backend.domain.meeting.repository.MeetingMemberRepository;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.timeline.entity.PostImage;
import com.backend.domain.timeline.entity.TimelinePost;
import com.backend.domain.timeline.repository.PostImageRepository;
import com.backend.domain.timeline.repository.TimelinePostRepository;
import com.backend.domain.user.entity.User;
import com.backend.support.fixture.DomainFixtures;
import java.util.List;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.Mock;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private MeetingService meetingService;

    @Mock
    private CardPaymentRepository cardPaymentRepository;

    @Mock
    private TimelinePostRepository timelinePostRepository;

    @Mock
    private PostImageRepository postImageRepository;

    @Mock
    private MemberFeeRepository memberFeeRepository;

    @Mock
    private MeetingMemberRepository meetingMemberRepository;

    @InjectMocks
    private DashboardService dashboardService;

    @Test
    void 대시보드는_최근소비_타임라인_회비현황을_한번에_조합한다() {
        // 준비: 대시보드 집계에 필요한 모임, 결제, 게시물, 회비 데이터를 준비한다.
        User owner = DomainFixtures.user(1L);
        User member = DomainFixtures.user(2L);
        Account meetingAccount = DomainFixtures.account(10L, owner);
        Meeting meeting = DomainFixtures.meeting(100L, meetingAccount);
        CardProduct cardProduct = DomainFixtures.cardProduct(1L);
        UserCard userCard = DomainFixtures.userCard(20L, owner, cardProduct, meetingAccount.getAccountNo());
        CardPayment payment1 = DomainFixtures.cardPayment(1L, userCard, meetingAccount, meeting, "PAY-1");
        CardPayment payment2 = DomainFixtures.cardPayment(2L, userCard, meetingAccount, meeting, "PAY-2");
        TimelinePost post1 = DomainFixtures.publishedPost(300L, meeting, owner);
        TimelinePost post2 = DomainFixtures.publishedPost(301L, meeting, member);
        MeetingMember ownerMember = DomainFixtures.meetingMember(1L, meeting, owner, MeetingRole.OWNER);
        MeetingMember memberMember = DomainFixtures.meetingMember(2L, meeting, member, MeetingRole.MEMBER);
        MemberFee paidFee = DomainFixtures.memberFee(10L, DomainFixtures.feeEvent(200L, meeting, FeeType.EQUAL), ownerMember, 10_000L);
        paidFee.markAsProcessing();
        paidFee.markAsPaid("TX-1");
        MemberFee pendingFee = DomainFixtures.memberFee(11L, DomainFixtures.feeEvent(201L, meeting, FeeType.EQUAL), memberMember, 10_000L);

        when(meetingService.ensureActiveMember(1L, 100L)).thenReturn(meeting);
        when(cardPaymentRepository.findTop2ByMeetingMeetingIdAndStatusOrderByCreatedAtDesc(100L, "APPROVED")).thenReturn(List.of(payment1, payment2));
        when(timelinePostRepository.findTop2ByMeetingMeetingIdOrderByCreatedAtDesc(100L)).thenReturn(List.of(post1, post2));
        when(postImageRepository.findAllByPostPostIdOrderBySortOrderAsc(300L)).thenReturn(List.of(PostImage.create(post1, "/api/v1/images/100/300/one.jpg", 0)));
        when(postImageRepository.findAllByPostPostIdOrderBySortOrderAsc(301L)).thenReturn(List.of(PostImage.create(post2, "/api/v1/images/100/301/two.jpg", 0)));
        when(memberFeeRepository.findByMeetingAndDueDateRange(org.mockito.ArgumentMatchers.eq(100L), any(), any())).thenReturn(List.of(paidFee, pendingFee));
        when(meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(100L, "ACTIVE")).thenReturn(List.of(ownerMember, memberMember));

        // 실행: 대시보드 집계를 수행한다.
        DashboardResponse response = dashboardService.getDashboard(1L, 100L, 5);

        // 검증: 각 섹션이 기대한 개수와 값으로 조합되어야 한다.
        assertThat(response.meetingSummary().meetingName()).isEqualTo(meeting.getTitle());
        assertThat(response.expenses()).hasSize(2);
        assertThat(response.timelines()).hasSize(2);
        assertThat(response.feeStatus().paidMemberCount()).isEqualTo(1);
        assertThat(response.feeStatus().totalMemberCount()).isEqualTo(2);
    }

    @Test
    void 대시보드는_구제된_멤버상태를_그대로_내려준다() {
        User owner = DomainFixtures.user(1L);
        User member = DomainFixtures.user(2L);
        Account meetingAccount = DomainFixtures.account(10L, owner);
        Meeting meeting = DomainFixtures.meeting(100L, meetingAccount);
        MeetingMember ownerMember = DomainFixtures.meetingMember(1L, meeting, owner, MeetingRole.OWNER);
        MeetingMember memberMember = DomainFixtures.meetingMember(2L, meeting, member, MeetingRole.MEMBER);
        MemberFee rescuedFee = MemberFee.createRescued(
                DomainFixtures.feeEvent(200L, meeting, FeeType.RESCUE),
                memberMember,
                java.time.LocalDate.now()
        );

        when(meetingService.ensureActiveMember(1L, 100L)).thenReturn(meeting);
        when(cardPaymentRepository.findTop2ByMeetingMeetingIdAndStatusOrderByCreatedAtDesc(100L, "APPROVED")).thenReturn(List.of());
        when(timelinePostRepository.findTop2ByMeetingMeetingIdOrderByCreatedAtDesc(100L)).thenReturn(List.of());
        when(memberFeeRepository.findByMeetingAndDueDateRange(org.mockito.ArgumentMatchers.eq(100L), any(), any())).thenReturn(List.of(rescuedFee));
        when(meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(100L, "ACTIVE")).thenReturn(List.of(ownerMember, memberMember));

        DashboardResponse response = dashboardService.getDashboard(1L, 100L, 5);

        assertThat(response.feeStatus().paidMemberCount()).isZero();
        assertThat(response.feeStatus().members())
                .extracting(FeeMemberItem::status)
                .containsExactly("RESCUED");
    }
}
