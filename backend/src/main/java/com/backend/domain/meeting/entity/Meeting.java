package com.backend.domain.meeting.entity;

import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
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
    private Integer duesDay; // 1~31

    @Column(nullable = false)
    private Double lateInterestRate; // 연체 이자율 (%)

    @Column(nullable = false, length = 20)
    private String status; // ACTIVE, CLOSED

    @Column(nullable = false, unique = true, length = 100)
    private String inviteCode;

    @Builder
    private Meeting(String title, String description, String coverImg, Long duesAmount, Integer duesDay, Double lateInterestRate) {
        this.title = title;
        this.description = description;
        this.coverImg = coverImg;
        this.duesAmount = duesAmount;
        this.duesDay = duesDay;
        this.lateInterestRate = lateInterestRate != null ? lateInterestRate : 0.0;
        this.status = "ACTIVE";
        this.inviteCode = UUID.randomUUID().toString();
    }

    public static Meeting create(String title, String description, String coverImg, Long duesAmount, Integer duesDay, Double lateInterestRate) {
        return Meeting.builder()
                .title(title)
                .description(description)
                .coverImg(coverImg)
                .duesAmount(duesAmount)
                .duesDay(duesDay)
                .lateInterestRate(lateInterestRate)
                .build();
    }

    public void updateInfo(String title, String description, String coverImg, Long duesAmount, Integer duesDay, Double lateInterestRate) {
        this.title = title;
        this.description = description;
        this.coverImg = coverImg;
        this.duesAmount = duesAmount;
        this.duesDay = duesDay;
        this.lateInterestRate = lateInterestRate;
    }

    public void close() {
        this.status = "CLOSED";
    }
}
