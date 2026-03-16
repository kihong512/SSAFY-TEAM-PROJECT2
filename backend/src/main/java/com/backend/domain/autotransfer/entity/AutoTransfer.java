package com.backend.domain.autotransfer.entity;

import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.user.entity.User;
import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "auto_transfer")
public class AutoTransfer extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long autoTransferId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_id")
    private Meeting meeting;

    @Column(nullable = false)
    private Integer transferDay;

    @Column(nullable = false)
    private Long amount;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(length = 3)
    private String depositBankCode;

    @Column(length = 50)
    private String depositBankName;

    @Column(nullable = false, length = 50)
    private String depositAccountNo;

    @Column(nullable = false, length = 50)
    private String withdrawalAccountNo;

    @Builder
    private AutoTransfer(
            User user,
            Meeting meeting,
            Integer transferDay,
            Long amount,
            String depositBankCode,
            String depositBankName,
            String depositAccountNo,
            String withdrawalAccountNo
    ) {
        this.user = user;
        this.meeting = meeting;
        this.transferDay = transferDay;
        this.amount = amount;
        this.depositBankCode = depositBankCode;
        this.depositBankName = depositBankName;
        this.depositAccountNo = depositAccountNo;
        this.withdrawalAccountNo = withdrawalAccountNo;
        this.status = "ACTIVE";
    }

    public static AutoTransfer create(
            User user,
            Meeting meeting,
            Integer transferDay,
            Long amount,
            String depositBankCode,
            String depositBankName,
            String depositAccountNo,
            String withdrawalAccountNo
    ) {
        return AutoTransfer.builder()
                .user(user)
                .meeting(meeting)
                .transferDay(transferDay)
                .amount(amount)
                .depositBankCode(depositBankCode)
                .depositBankName(depositBankName)
                .depositAccountNo(depositAccountNo)
                .withdrawalAccountNo(withdrawalAccountNo)
                .build();
    }

    public void deactivate() {
        this.status = "INACTIVE";
    }

    public LocalDate calculateNextTransferDate(LocalDate today) {
        LocalDate candidate = today.withDayOfMonth(Math.min(transferDay, today.lengthOfMonth()));
        if (!candidate.isAfter(today)) {
            LocalDate nextMonth = today.plusMonths(1);
            candidate = nextMonth.withDayOfMonth(Math.min(transferDay, nextMonth.lengthOfMonth()));
        }
        return candidate;
    }
}
