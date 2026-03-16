package com.backend.domain.fee.service;

import com.backend.domain.fee.entity.FeeEvent;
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
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FeeService {

    private final FeeEventRepository feeEventRepository;
    private final MemberFeeRepository memberFeeRepository;
    private final MeetingMemberRepository meetingMemberRepository;
    private final MeetingService meetingService;
    private final NotificationService notificationService;

    public List<com.backend.domain.fee.dto.response.FeeStatusItem> getFees(Long userId, Long meetingId) {
        meetingService.ensureActiveMember(userId, meetingId);
        return memberFeeRepository.findMeetingFees(meetingId).stream()
                .map(com.backend.domain.fee.dto.response.FeeStatusItem::from)
                .toList();
    }

    @Transactional
    public com.backend.domain.fee.dto.response.SettlementResponse createSettlement(Long userId, Long meetingId, com.backend.domain.fee.dto.request.SettlementRequest request) {
        MeetingMember owner = meetingService.getMembership(userId, meetingId);
        if (owner.getRole() != MeetingRole.OWNER) {
            throw new BusinessException(ErrorCode.NOT_MEETING_OWNER);
        }
        Meeting meeting = owner.getMeeting();
        FeeType feeType = parseFeeType(request.type());
        List<MeetingMember> targets = request.targetMemberIds().stream()
                .map(memberId -> meetingMemberRepository.findById(memberId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.NOT_MEETING_MEMBER)))
                .toList();
        List<com.backend.domain.fee.dto.response.MemberAmount> allocations = allocateAmounts(feeType, request, targets);
        FeeEvent feeEvent = feeEventRepository.save(FeeEvent.create(meeting, feeType, request.totalAmount(), request.description()));
        LocalDate dueDate = resolveDueDate(meeting.getDuesDay());
        for (com.backend.domain.fee.dto.response.MemberAmount allocation : allocations) {
            MeetingMember target = targets.stream()
                    .filter(member -> member.getMeetingMemberId().equals(allocation.memberId()))
                    .findFirst()
                    .orElseThrow(() -> new BusinessException(ErrorCode.NOT_MEETING_MEMBER));
            memberFeeRepository.save(MemberFee.create(feeEvent, target, allocation.amount(), dueDate));
        }
        notificationService.sendBulk(
                targets.stream().map(member -> member.getUser().getUserId()).toList(),
                "DUES_REQUEST",
                "회비 납부 요청",
                meeting.getTitle() + " 정산 요청이 생성되었습니다.",
                "/meeting/" + meetingId + "/dues"
        );
        return new com.backend.domain.fee.dto.response.SettlementResponse(feeEvent.getFeeEventId(), allocations);
    }

    @Transactional
    public void completeEvent(Long userId, Long meetingId, Long feeEventId) {
        MeetingMember owner = meetingService.getMembership(userId, meetingId);
        if (owner.getRole() != MeetingRole.OWNER) {
            throw new BusinessException(ErrorCode.NOT_MEETING_OWNER);
        }
        FeeEvent feeEvent = feeEventRepository.findByFeeEventIdAndMeetingMeetingId(feeEventId, meetingId)
                .orElseThrow(() -> new BusinessException(ErrorCode.FEE_EVENT_NOT_FOUND));
        feeEvent.complete();
        notificationService.sendBulk(
                meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meetingId, "ACTIVE")
                        .stream()
                        .map(member -> member.getUser().getUserId())
                        .toList(),
                "SETTLEMENT",
                "정산 완료",
                owner.getMeeting().getTitle() + " 정산이 완료되었습니다.",
                "/meeting/" + meetingId + "/settlement"
        );
    }

    @Transactional
    public void completeMember(Long userId, Long meetingId, Long feeEventId, Long memberId) {
        MeetingMember owner = meetingService.getMembership(userId, meetingId);
        if (owner.getRole() != MeetingRole.OWNER) {
            throw new BusinessException(ErrorCode.NOT_MEETING_OWNER);
        }
        MemberFee memberFee = memberFeeRepository.findByFeeEventFeeEventIdAndMeetingMemberUserUserId(feeEventId, memberId)
                .orElseThrow(() -> new BusinessException(ErrorCode.MEMBER_FEE_NOT_FOUND));
        int updated = memberFeeRepository.markAsProcessing(memberFee.getMemberFeeId());
        if (updated == 0) {
            throw new BusinessException(ErrorCode.FEE_ALREADY_PROCESSING);
        }
        memberFee.markAsPaid("MANUAL-" + System.currentTimeMillis());
        notificationService.send(owner.getUser().getUserId(), "DUES_PAID", "회비 납부 완료", memberFee.getMeetingMember().getUser().getName() + "님이 회비를 납부했습니다.", "/meeting/" + meetingId + "/dues");
    }

    @Transactional
    public void applyOverdueInterest() {
        List<MemberFee> overdueFees = memberFeeRepository.findAllByDueDateBeforeAndStatus(LocalDate.now(), com.backend.domain.fee.entity.FeeStatus.PENDING);
        for (MemberFee memberFee : overdueFees) {
            Meeting meeting = memberFee.getFeeEvent().getMeeting();
            long nextInterest = memberFee.getInterestAmount() + Math.round(memberFee.getAmount() * meeting.getLateInterestRate() / 365 / 100);
            memberFee.updateInterest(nextInterest);
            notificationService.send(
                    memberFee.getMeetingMember().getUser().getUserId(),
                    "OVERDUE",
                    "회비 연체 알림",
                    "회비 납부 기한이 지났습니다. 빠른 납부 부탁드립니다.",
                    "/meeting/" + meeting.getMeetingId() + "/dues"
            );
        }
    }

    private List<com.backend.domain.fee.dto.response.MemberAmount> allocateAmounts(FeeType feeType, com.backend.domain.fee.dto.request.SettlementRequest request, List<MeetingMember> targets) {
        return switch (feeType) {
            case EQUAL -> equalAllocation(request.totalAmount(), targets);
            case RANDOM -> randomAllocation(request);
            case RESCUE -> rescueAllocation(request, targets);
            case REGULAR -> equalAllocation(request.totalAmount(), targets);
        };
    }

    private List<com.backend.domain.fee.dto.response.MemberAmount> equalAllocation(Long totalAmount, List<MeetingMember> targets) {
        long base = totalAmount / targets.size();
        long remainder = totalAmount % targets.size();
        List<com.backend.domain.fee.dto.response.MemberAmount> allocations = new ArrayList<>();
        for (MeetingMember target : targets) {
            long amount = base + (remainder > 0 ? 1 : 0);
            remainder = Math.max(remainder - 1, 0);
            allocations.add(new com.backend.domain.fee.dto.response.MemberAmount(target.getMeetingMemberId(), amount));
        }
        return allocations;
    }

    private List<com.backend.domain.fee.dto.response.MemberAmount> randomAllocation(com.backend.domain.fee.dto.request.SettlementRequest request) {
        if (request.memberAmounts() == null || request.memberAmounts().isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_SETTLEMENT_REQUEST, "RANDOM 정산은 memberAmounts가 필요합니다.");
        }
        long sum = request.memberAmounts().stream().mapToLong(com.backend.domain.fee.dto.response.MemberAmount::amount).sum();
        if (sum != request.totalAmount()) {
            throw new BusinessException(ErrorCode.INVALID_SETTLEMENT_REQUEST, "멤버별 금액 합계가 총액과 일치해야 합니다.");
        }
        return request.memberAmounts();
    }

    private List<com.backend.domain.fee.dto.response.MemberAmount> rescueAllocation(com.backend.domain.fee.dto.request.SettlementRequest request, List<MeetingMember> targets) {
        if (request.rescueMemberIds() == null) {
            throw new BusinessException(ErrorCode.INVALID_SETTLEMENT_REQUEST, "RESCUE 정산은 rescueMemberIds가 필요합니다.");
        }
        List<MeetingMember> payableMembers = targets.stream()
                .filter(member -> !request.rescueMemberIds().contains(member.getMeetingMemberId()))
                .toList();
        return equalAllocation(request.totalAmount(), payableMembers);
    }

    private FeeType parseFeeType(String type) {
        try {
            return FeeType.valueOf(type.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.INVALID_SETTLEMENT_REQUEST, "지원하지 않는 정산 방식입니다.");
        }
    }

    private LocalDate resolveDueDate(Integer duesDay) {
        LocalDate now = LocalDate.now();
        LocalDate due = now.withDayOfMonth(Math.min(duesDay, now.lengthOfMonth()));
        if (due.isBefore(now)) {
            LocalDate nextMonth = now.plusMonths(1);
            due = nextMonth.withDayOfMonth(Math.min(duesDay, nextMonth.lengthOfMonth()));
        }
        return due;
    }
}
