package com.backend.domain.fee.dto.response;

import com.backend.domain.fee.entity.MemberFee;

public record FeeStatusItem(
        Long feeEventId,
        String feeEventTitle,
        String feeEventType,
        String feeEventDueDate,
        String feeEventCreatedAt,
        Long memberId,
        String userName,
        Long amount,
        String status
) {
    public static FeeStatusItem from(MemberFee memberFee) {
        String status = switch (memberFee.getStatus()) {
            case PAID -> "COMPLETED";
            case RESCUED -> "RESCUED";
            default -> memberFee.getStatus().name();
        };
        return new FeeStatusItem(
                memberFee.getFeeEvent().getFeeEventId(),
                memberFee.getFeeEvent().getDescription(),
                memberFee.getFeeEvent().getType().name(),
                memberFee.getFeeEvent().getDueDate() != null ? memberFee.getFeeEvent().getDueDate().toString() : null,
                memberFee.getFeeEvent().getCreatedAt().toString(),
                memberFee.getMeetingMember().getUser().getUserId(),
                memberFee.getMeetingMember().getUser().getName(),
                memberFee.getAmount(),
                status
        );
    }
}
