package com.backend.domain.fee.entity;

import com.backend.domain.meeting.entity.Meeting;
import com.backend.global.entity.BaseTimeEntity;
import java.time.LocalDate;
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
    private FeeType type;

    @Column(nullable = false)
    private Long totalAmount;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FeeEventStatus status;

    private LocalDate dueDate;

    @Builder
    private FeeEvent(Meeting meeting, FeeType type, Long totalAmount, String description, LocalDate dueDate) {
        this.meeting = meeting;
        this.type = type;
        this.totalAmount = totalAmount;
        this.description = description;
        this.status = FeeEventStatus.PENDING;
        this.dueDate = dueDate;
    }

    public static FeeEvent create(Meeting meeting, FeeType type, Long totalAmount, String description, LocalDate dueDate) {
        return FeeEvent.builder()
                .meeting(meeting)
                .type(type)
                .totalAmount(totalAmount)
                .description(description)
                .dueDate(dueDate)
                .build();
    }

    public void complete() {
        this.status = FeeEventStatus.COMPLETED;
    }
}
