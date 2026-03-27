package com.backend.domain.fee.entity;

import com.backend.domain.meeting.entity.MeetingMember;
import com.backend.global.entity.BaseTimeEntity;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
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
    private FeeStatus status;

    private LocalDateTime paidAt;

    private String transactionUniqueNo;

    @Column(nullable = false)
    private Long interestAmount;

    private LocalDate dueDate;

    @Builder
    private MemberFee(FeeEvent feeEvent, MeetingMember meetingMember, Long amount, LocalDate dueDate, FeeStatus status) {
        this.feeEvent = feeEvent;
        this.meetingMember = meetingMember;
        this.amount = amount;
        this.status = status;
        this.interestAmount = 0L;
        this.dueDate = dueDate;
    }

    public static MemberFee create(FeeEvent feeEvent, MeetingMember meetingMember, Long amount, LocalDate dueDate) {
        return MemberFee.builder()
                .feeEvent(feeEvent)
                .meetingMember(meetingMember)
                .amount(amount)
                .dueDate(dueDate)
                .status(FeeStatus.PENDING)
                .build();
    }

    public static MemberFee createRescued(FeeEvent feeEvent, MeetingMember meetingMember, LocalDate dueDate) {
        return MemberFee.builder()
                .feeEvent(feeEvent)
                .meetingMember(meetingMember)
                .amount(0L)
                .dueDate(dueDate)
                .status(FeeStatus.RESCUED)
                .build();
    }

    public void markAsProcessing() {
        if (this.status != FeeStatus.PENDING) {
            throw new BusinessException(ErrorCode.INVALID_FEE_STATUS);
        }
        this.status = FeeStatus.PROCESSING;
    }

    public void rollbackToPending() {
        if (this.status == FeeStatus.PROCESSING) {
            this.status = FeeStatus.PENDING;
        }
    }

    public void markAsPaid(String transactionUniqueNo) {
        if (this.status != FeeStatus.PROCESSING) {
            throw new BusinessException(ErrorCode.INVALID_FEE_STATUS);
        }
        this.status = FeeStatus.PAID;
        this.paidAt = LocalDateTime.now();
        this.transactionUniqueNo = transactionUniqueNo;
    }

    public void markAsPaidDirectly() {
        this.status = FeeStatus.PAID;
        this.paidAt = LocalDateTime.now();
        this.transactionUniqueNo = "ZERO_AMOUNT";
    }

    public void updateInterest(Long interestAmount) {
        this.interestAmount = interestAmount;
    }
}
