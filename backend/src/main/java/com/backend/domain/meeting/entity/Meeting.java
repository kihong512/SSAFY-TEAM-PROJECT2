package com.backend.domain.meeting.entity;

import com.backend.domain.account.entity.Account;
import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Meeting extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long meetingId;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 255)
    private String coverImg;

    @Column(nullable = false)
    private Long duesAmount;

    @Column(nullable = false)
    private Integer duesDay;

    @Column(nullable = false)
    private Double lateInterestRate;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(nullable = false, unique = true, length = 20)
    private String inviteCode;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_account_id", unique = true)
    private Account meetingAccount;

    @Builder
    private Meeting(
            String title,
            String description,
            String coverImg,
            Long duesAmount,
            Integer duesDay,
            Double lateInterestRate,
            Account meetingAccount
    ) {
        this.title = title;
        this.description = description;
        this.coverImg = coverImg;
        this.duesAmount = duesAmount != null ? duesAmount : 0L;
        this.duesDay = duesDay != null ? duesDay : 1;
        this.lateInterestRate = lateInterestRate != null ? lateInterestRate : 0.0;
        this.status = "ACTIVE";
        this.inviteCode = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        this.meetingAccount = meetingAccount;
    }

    public static Meeting create(
            String title,
            String description,
            String coverImg,
            Long duesAmount,
            Integer duesDay,
            Double lateInterestRate,
            Account meetingAccount
    ) {
        return Meeting.builder()
                .title(title)
                .description(description)
                .coverImg(coverImg)
                .duesAmount(duesAmount)
                .duesDay(duesDay)
                .lateInterestRate(lateInterestRate)
                .meetingAccount(meetingAccount)
                .build();
    }

    public void updateInfo(
            String title,
            String description,
            String coverImg,
            Long duesAmount,
            Integer duesDay,
            Double lateInterestRate,
            Account meetingAccount
    ) {
        this.title = title;
        this.description = description;
        this.coverImg = coverImg;
        this.duesAmount = duesAmount != null ? duesAmount : 0L;
        this.duesDay = duesDay != null ? duesDay : 1;
        this.lateInterestRate = lateInterestRate != null ? lateInterestRate : 0.0;
        this.meetingAccount = meetingAccount;
    }

    public void patch(
            String title,
            String description,
            String coverImg,
            Long duesAmount,
            Integer duesDay,
            Double lateInterestRate,
            Account meetingAccount
    ) {
        if (title != null) this.title = title;
        if (description != null) this.description = description;
        if (coverImg != null) this.coverImg = coverImg;
        if (duesAmount != null) this.duesAmount = duesAmount;
        if (duesDay != null) this.duesDay = duesDay;
        if (lateInterestRate != null) this.lateInterestRate = lateInterestRate;
        if (meetingAccount != null) this.meetingAccount = meetingAccount;
    }

    public void delete() {
        this.status = "DELETED";
        this.meetingAccount = null;
    }
}
