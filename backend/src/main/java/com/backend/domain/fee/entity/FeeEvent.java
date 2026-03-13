package com.backend.domain.fee.entity;

import com.backend.domain.meeting.entity.Meeting;
import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "fee_event")
public class FeeEvent extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long feeEventId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meeting_id", nullable = false)
    private Meeting meeting;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FeeType type; // EQUAL, RANDOM, RESCUE, REGULAR

    @Column(nullable = false)
    private Long totalAmount;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FeeStatus status; // PENDING, COMPLETED

    @Builder
    private FeeEvent(Meeting meeting, FeeType type, Long totalAmount, String description) {
        this.meeting = meeting;
        this.type = type;
        this.totalAmount = totalAmount;
        this.description = description;
        this.status = FeeStatus.PENDING;
    }

    public static FeeEvent create(Meeting meeting, FeeType type, Long totalAmount, String description) {
        return FeeEvent.builder()
                .meeting(meeting)
                .type(type)
                .totalAmount(totalAmount)
                .description(description)
                .build();
    }

    public void complete() {
        this.status = FeeStatus.PAID; // 여기서 PAID는 COMPLETED의 의미로 사용
    }
}
