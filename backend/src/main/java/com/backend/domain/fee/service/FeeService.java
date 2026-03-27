package com.backend.domain.fee.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.fee.dto.request.SettlementRequest;
import com.backend.domain.fee.dto.response.FeeStatusItem;
import com.backend.domain.fee.dto.response.MemberAmount;
import com.backend.domain.fee.dto.response.SettlementResponse;
import com.backend.domain.fee.entity.*;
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
import com.backend.global.ssafy.SsafyApiClient;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FeeService {

    private final FeeEventRepository feeEventRepository;
    private final MemberFeeRepository memberFeeRepository;
    private final MeetingMemberRepository meetingMemberRepository;
    private final MeetingService meetingService;
    private final NotificationService notificationService;
    private final SsafyApiClient ssafyApiClient;
    private final AccountRepository accountRepository;
    private final FeeTransactionService feeTransactionService;

    public List<FeeStatusItem> getFees(Long userId, Long meetingId) {
        meetingService.ensureActiveMember(userId, meetingId);
        return memberFeeRepository.findMeetingFees(meetingId).stream()
                .map(FeeStatusItem::from)
                .toList();
    }

    @Transactional
    public SettlementResponse createSettlement(Long userId, Long meetingId, SettlementRequest request) {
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
        Map<Long, MeetingMember> targetsById = targets.stream()
                .collect(Collectors.toMap(MeetingMember::getMeetingMemberId, member -> member));
        Set<Long> rescueMemberIds = feeType == FeeType.RESCUE
                ? Set.copyOf(Optional.ofNullable(request.rescueMemberIds()).orElse(List.of()))
                : Set.of();
        List<MemberAmount> allocations = allocateAmounts(feeType, request, targets);
        LocalDate dueDate = request.dueDate();
        FeeEvent feeEvent = feeEventRepository
                .save(FeeEvent.create(meeting, feeType, request.totalAmount(), request.description(), dueDate));
        for (MemberAmount allocation : allocations) {
            MeetingMember target = Optional.ofNullable(targetsById.get(allocation.memberId()))
                    .orElseThrow(() -> new BusinessException(ErrorCode.NOT_MEETING_MEMBER));
            boolean isRescuedMember = rescueMemberIds.contains(allocation.memberId());
            MemberFee memberFee = isRescuedMember
                    ? MemberFee.createRescued(feeEvent, target, dueDate)
                    : MemberFee.create(feeEvent, target, allocation.amount(), dueDate);

            if (!isRescuedMember && allocation.amount() == 0) {
                memberFee.markAsPaidDirectly();
            }
            memberFeeRepository.save(memberFee);
        }
        Set<Long> payableMemberIds = allocations.stream()
                .filter(allocation -> !rescueMemberIds.contains(allocation.memberId()) && allocation.amount() > 0)
                .map(MemberAmount::memberId)
                .collect(Collectors.toSet());
        List<Long> payableUserIds = targets.stream()
                .filter(member -> payableMemberIds.contains(member.getMeetingMemberId()))
                .map(member -> member.getUser().getUserId())
                .toList();
        if (!payableUserIds.isEmpty()) {
            notificationService.sendBulk(
                    payableUserIds,
                    "DUES_REQUEST",
                    "회비 납부 요청",
                    meeting.getTitle() + " 정산 요청이 생성되었습니다.",
                    "/meeting/" + meetingId + "/dues");
        }
        return new SettlementResponse(feeEvent.getFeeEventId(), allocations);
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
                "/meeting/" + meetingId + "/settlement");
    }

    /**
     * 특정 멤버의 정산을 완료 처리합니다. (실제 계좌 이체 수행)
     */
    @Transactional
    public void completeMember(Long userId, Long meetingId, Long feeEventId, Long memberId,
            String withdrawalAccountNo) {
        log.info("정산 멤버 완료 처리 시작: meetingId={}, feeEventId={}, memberId={}, accountNo={}", meetingId, feeEventId,
                memberId, withdrawalAccountNo);

        // 1. 권한 및 대상 확인
        MeetingMember caller = meetingService.getMembership(userId, meetingId);

        // 권한 체크: 모임장이거나, 납부 대상 본인이어야 함
        if (caller.getRole() != MeetingRole.OWNER && !userId.equals(memberId)) {
            throw new BusinessException(ErrorCode.NOT_MEETING_OWNER, "모임장이거나 본인만 납부할 수 있습니다.");
        }

        MemberFee memberFee = memberFeeRepository
                .findByFeeEventFeeEventIdAndMeetingMemberUserUserId(feeEventId, memberId)
                .orElseThrow(() -> new BusinessException(ErrorCode.MEMBER_FEE_NOT_FOUND));

        // 2. 계좌 정보 조회 (출금: 멤버의 개인 계좌, 입금: 모임 전용 계좌)
        Account withdrawalAccount = accountRepository.findByAccountNoAndStatus(withdrawalAccountNo, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND, "활성화된 출금 계좌를 찾을 수 없습니다."));

        // 출금 계좌 소유주 확인
        if (!withdrawalAccount.getUser().getUserId().equals(memberId)) {
            throw new BusinessException(ErrorCode.ACCOUNT_NOT_OWNED, "출금 계좌의 소유주가 일치하지 않습니다.");
        }

        Account depositAccount = memberFee.getFeeEvent().getMeeting().getMeetingAccount();
        if (depositAccount == null) {
            throw new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND, "모임에 연결된 공용 계좌가 없습니다.");
        }

        // --- [중요] 지연 로딩 문제 방지를 위해 필요한 정보를 트랜잭션 내에서 미리 로드 ---
        String memberUserKey = memberFee.getMeetingMember().getUser().getUserKey();
        String ownerUserKey = depositAccount.getUser().getUserKey();
        Long ownerUserId = depositAccount.getUser().getUserId();
        String meetingTitle = caller.getMeeting().getTitle();
        String depositAccountNo = depositAccount.getAccountNo();
        String depositBankCode = depositAccount.getBankCode();
        Long totalAmount = memberFee.getAmount() + memberFee.getInterestAmount();
        String memberName = memberFee.getMeetingMember().getUser().getName();
        // -----------------------------------------------------------------------

        // 3. 중복 처리 방지를 위한 상태 선점 (PENDING -> PROCESSING)
        int updated = memberFeeRepository.markAsProcessing(memberFee.getMemberFeeId());
        if (updated == 0) {
            throw new BusinessException(ErrorCode.FEE_ALREADY_PROCESSING);
        }
        // DB와 영속성 컨텍스트 동기화 (Entity 상태 수동 업데이트)
        memberFee.markAsProcessing();

        // 4. SSAFY API 이체 호출 (트랜잭션 밖에서 수행)
        SsafyApiClient.TransferResult transferResult;
        try {
            transferResult = ssafyApiClient.transfer(
                    memberUserKey,
                    withdrawalAccountNo,
                    depositBankCode,
                    depositAccountNo,
                    totalAmount,
                    "정산납부: " + meetingTitle + "(" + memberName + ")");
            log.info("SSAFY 이체 성공: transactionUniqueNo={}", transferResult.transactionUniqueNo());
        } catch (Exception e) {
            log.error("SSAFY 이체 실패: {}", e.getMessage());
            feeTransactionService.rollbackStatus(memberFee.getMemberFeeId());
            throw e;
        }

        // 5. 로컬 DB 상태 반영 (별도 트랜잭션)
        try {
            feeTransactionService.saveMemberPaidStatus(
                    memberFee.getMemberFeeId(),
                    transferResult,
                    ownerUserId,
                    meetingId,
                    withdrawalAccountNo,
                    depositAccountNo,
                    ownerUserKey,
                    memberUserKey);
        } catch (Exception e) {
            log.error("로컬 DB 저장 실패(SSAFY 이체는 성공): {}", e.getMessage());
            String requestData = String.format("출금계좌: %s, 입금계좌: %s, 금액: %d",
                    withdrawalAccount.getAccountNo(), depositAccount.getAccountNo(), memberFee.getAmount());
            feeTransactionService.saveFailedTransaction(memberFee, transferResult, requestData, e.getMessage());
            throw new BusinessException(ErrorCode.LOCAL_SAVE_FAILED, "이체는 성공했으나 상태 반영에 실패했습니다. 곧 자동 복구됩니다.");
        }

        // 6. 전체 정산 자동 종료 체크 (트리거)
        checkAndCompleteEvent(feeEventId, meetingId, caller.getMeeting().getTitle());
    }

    private void checkAndCompleteEvent(Long feeEventId, Long meetingId, String meetingTitle) {
        boolean hasPending = memberFeeRepository.existsByFeeEventFeeEventIdAndStatus(feeEventId, FeeStatus.PENDING);
        if (!hasPending) {
            FeeEvent feeEvent = feeEventRepository.findById(feeEventId)
                    .orElseThrow(() -> new BusinessException(ErrorCode.FEE_EVENT_NOT_FOUND));

            if (feeEvent.getStatus() != FeeEventStatus.COMPLETED) {
                feeEvent.complete();
                log.info("모든 멤버 납부 완료 - 정산 이벤트 자동 종료: feeEventId={}", feeEventId);

                // 모든 멤버에게 정산 완료 알림 발송
                notificationService.sendBulk(
                        meetingMemberRepository
                                .findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(meetingId, "ACTIVE")
                                .stream()
                                .map(member -> member.getUser().getUserId())
                                .toList(),
                        "SETTLEMENT",
                        "정산 완료",
                        meetingTitle + " 정산이 자동으로 완료되었습니다.",
                        "/meeting/" + meetingId + "/settlement");
            }
        }
    }

    @Transactional
    public void applyOverdueInterest() {
        List<MemberFee> overdueFees = memberFeeRepository.findAllByDueDateBeforeAndStatus(LocalDate.now(),
                FeeStatus.PENDING);
        for (MemberFee memberFee : overdueFees) {
            Meeting meeting = memberFee.getFeeEvent().getMeeting();
            long nextInterest = memberFee.getInterestAmount()
                    + Math.round(memberFee.getAmount() * meeting.getLateInterestRate() / 365 / 100);
            memberFee.updateInterest(nextInterest);
            notificationService.send(
                    memberFee.getMeetingMember().getUser().getUserId(),
                    "OVERDUE",
                    "회비 연체 알림",
                    "회비 납부 기한이 지났습니다. 빠른 납부 부탁드립니다.",
                    "/meeting/" + meeting.getMeetingId() + "/dues");
        }
    }

    private List<MemberAmount> allocateAmounts(FeeType feeType, SettlementRequest request,
            List<MeetingMember> targets) {
        return switch (feeType) {
            case EQUAL -> equalAllocation(request.totalAmount(), targets);
            case RANDOM -> randomAllocation(request);
            case RESCUE -> rescueAllocation(request, targets);
            case REGULAR -> equalAllocation(request.totalAmount(), targets);
        };
    }

    private List<MemberAmount> equalAllocation(Long totalAmount, List<MeetingMember> targets) {
        long base = totalAmount / targets.size();
        long remainder = totalAmount % targets.size();
        List<MemberAmount> allocations = new ArrayList<>();
        for (MeetingMember target : targets) {
            long amount = base + (remainder > 0 ? 1 : 0);
            remainder = Math.max(remainder - 1, 0);
            allocations.add(new MemberAmount(target.getMeetingMemberId(), amount));
        }
        return allocations;
    }

    private List<MemberAmount> randomAllocation(SettlementRequest request) {
        if (request.memberAmounts() == null || request.memberAmounts().isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_SETTLEMENT_REQUEST, "RANDOM 정산은 memberAmounts가 필요합니다.");
        }
        long sum = request.memberAmounts().stream().mapToLong(MemberAmount::amount).sum();
        if (sum != request.totalAmount()) {
            throw new BusinessException(ErrorCode.INVALID_SETTLEMENT_REQUEST, "멤버별 금액 합계가 총액과 일치해야 합니다.");
        }
        return request.memberAmounts();
    }

    private List<MemberAmount> rescueAllocation(SettlementRequest request, List<MeetingMember> targets) {
        if (request.rescueMemberIds() == null) {
            throw new BusinessException(ErrorCode.INVALID_SETTLEMENT_REQUEST, "RESCUE 정산은 rescueMemberIds가 필요합니다.");
        }
        Set<Long> targetMemberIds = targets.stream()
                .map(MeetingMember::getMeetingMemberId)
                .collect(Collectors.toSet());
        Set<Long> rescueMemberIds = Set.copyOf(request.rescueMemberIds());
        if (!targetMemberIds.containsAll(rescueMemberIds)) {
            throw new BusinessException(ErrorCode.INVALID_SETTLEMENT_REQUEST, "구제 대상은 정산 대상 멤버여야 합니다.");
        }
        List<MeetingMember> payableMembers = targets.stream()
                .filter(member -> !rescueMemberIds.contains(member.getMeetingMemberId()))
                .toList();
        if (payableMembers.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_SETTLEMENT_REQUEST, "최소 1명은 정산 대상에 남아 있어야 합니다.");
        }
        Map<Long, Long> payableAmounts = equalAllocation(request.totalAmount(), payableMembers).stream()
                .collect(Collectors.toMap(MemberAmount::memberId, MemberAmount::amount));
        return targets.stream()
                .map(member -> new MemberAmount(
                        member.getMeetingMemberId(),
                        payableAmounts.getOrDefault(member.getMeetingMemberId(), 0L)))
                .toList();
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
