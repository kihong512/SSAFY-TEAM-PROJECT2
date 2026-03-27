package com.backend.domain.dashboard.service;

import com.backend.domain.card.repository.CardPaymentRepository;
import com.backend.domain.dashboard.dto.response.DashboardResponse;
import com.backend.domain.dashboard.dto.response.ExpenseItem;
import com.backend.domain.dashboard.dto.response.FeeMemberItem;
import com.backend.domain.dashboard.dto.response.FeeStatus;
import com.backend.domain.dashboard.dto.response.MeetingSummary;
import com.backend.domain.dashboard.dto.response.TimelineItem;
import com.backend.domain.fee.repository.MemberFeeRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.repository.MeetingMemberRepository;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.timeline.repository.PostImageRepository;
import com.backend.domain.timeline.repository.TimelinePostRepository;
import com.backend.domain.fee.entity.MemberFee;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final MeetingService meetingService;
    private final CardPaymentRepository cardPaymentRepository;
    private final TimelinePostRepository timelinePostRepository;
    private final PostImageRepository postImageRepository;
    private final MemberFeeRepository memberFeeRepository;
    private final MeetingMemberRepository meetingMemberRepository;

    private String toClientFeeStatus(MemberFee memberFee) {
        return switch (memberFee.getStatus()) {
            case PAID -> "COMPLETED";
            case RESCUED -> "RESCUED";
            default -> memberFee.getStatus().name();
        };
    }

    public DashboardResponse getDashboard(Long userId, Long meetingId, int memberLimit) {
        Meeting meeting = meetingService.ensureActiveMember(userId, meetingId);
        MeetingSummary meetingSummary = new MeetingSummary(
                meeting.getTitle(),
                meeting.getMeetingAccount() != null ? meeting.getMeetingAccount().getAccountBalance() : 0L,
                meeting.getDuesAmount() != null && meeting.getDuesAmount() > 0 ? "REGULAR" : "IRREGULAR",
                meeting.getDuesAmount() != null && meeting.getDuesAmount() > 0 ? meeting.getDuesAmount() : null,
                meeting.getMeetingAccount() != null ? meeting.getMeetingAccount().getAccountNo() : null
        );
        List<ExpenseItem> expenses = cardPaymentRepository.findTop2ByMeetingMeetingIdAndStatusOrderByCreatedAtDesc(meetingId, "APPROVED")
                .stream()
                .map(payment -> new ExpenseItem(
                        payment.getTransactionDate().substring(4, 6) + "/" + payment.getTransactionDate().substring(6, 8),
                        payment.getCategoryName(),
                        payment.getMerchantName(),
                        payment.getPaymentBalance()
                ))
                .toList();
        List<TimelineItem> timelines = timelinePostRepository.findTop2ByMeetingMeetingIdOrderByCreatedAtDesc(meetingId)
                .stream()
                .map(post -> new TimelineItem(
                        post.getPostId(),
                        post.getTitle(),
                        post.getCreatedAt().toLocalDate().toString(),
                        postImageRepository.findAllByPostPostIdOrderBySortOrderAsc(post.getPostId()).stream().findFirst().map(image -> image.getImageUrl()).orElse(null)
                ))
                .toList();
        LocalDate now = LocalDate.now();
        List<FeeMemberItem> feeMembers = memberFeeRepository.findByMeetingAndDueDateRange(
                        meetingId,
                        now.withDayOfMonth(1),
                        now.withDayOfMonth(now.lengthOfMonth())
                ).stream()
                .limit(Math.max(memberLimit, 1))
                .map(memberFee -> new FeeMemberItem(
                        memberFee.getMeetingMember().getUser().getUserId(),
                        memberFee.getMeetingMember().getUser().getName(),
                        memberFee.getMeetingMember().getUser().getProfileImg(),
                        toClientFeeStatus(memberFee)
                ))
                .toList();
        int totalMemberCount = meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meetingId, "ACTIVE").size();
        int paidMemberCount = (int) memberFeeRepository.findByMeetingAndDueDateRange(
                        meetingId,
                        now.withDayOfMonth(1),
                        now.withDayOfMonth(now.lengthOfMonth())
                ).stream()
                .filter(memberFee -> "PAID".equals(memberFee.getStatus().name()))
                .count();
        FeeStatus feeStatus = new FeeStatus(
                meeting.getTitle(),
                totalMemberCount,
                paidMemberCount,
                feeMembers
        );
        return new DashboardResponse(meetingSummary, expenses, timelines, feeStatus);
    }
}
