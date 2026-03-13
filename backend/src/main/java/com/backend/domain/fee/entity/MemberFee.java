package com.backend.domain.fee.entity;

import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.global.entity.BaseTimeEntity;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "member_fee")
public class MemberFee extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long memberFeeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fee_event_id", nullable = false)
    private FeeEvent feeEvent;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_member_id", nullable = false)
    private MeetingMember meetingMember;

    @Column(nullable = false)
    private Long amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FeeStatus status; // PENDING, PROCESSING, PAID

    private LocalDateTime paidAt;

    private String transactionUniqueNo; // SSAFY 이체 거래 고유 번호

    @Column(nullable = false)
    private Long interestAmount; // 누적 연체 이자

    @Builder
    private MemberFee(FeeEvent feeEvent, MeetingMember meetingMember, Long amount) {
        this.feeEvent = feeEvent;
        this.meetingMember = meetingMember;
        this.amount = amount;
        this.status = FeeStatus.PENDING;
        this.interestAmount = 0L;
    }

    public static MemberFee create(FeeEvent feeEvent, MeetingMember meetingMember, Long amount) {
        return MemberFee.builder()
                .feeEvent(feeEvent)
                .meetingMember(meetingMember)
                .amount(amount)
                .build();
    }

    // AGENTS.md 4.4 원칙 준수: 상태 전이 메서드
    public void markAsPaid(String transactionUniqueNo) {
        if (this.status != FeeStatus.PROCESSING) {
            throw new BusinessException(ErrorCode.INVALID_FEE_STATUS);
        }
        this.status = FeeStatus.PAID;
        this.paidAt = LocalDateTime.now();
        this.transactionUniqueNo = transactionUniqueNo;
    }

    public void updateInterest(Long interestAmount) {
        this.interestAmount = interestAmount;
    }
}
