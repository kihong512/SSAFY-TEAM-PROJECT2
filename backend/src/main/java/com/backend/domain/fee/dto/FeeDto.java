package com.backend.domain.fee.dto;

import com.backend.domain.fee.entity.MemberFee;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public final class FeeDto {

    private FeeDto() {
    }

    public record SettlementRequest(
            @NotNull Long totalAmount,
            @NotBlank String description,
            @NotBlank String type,
            @NotEmpty List<Long> targetMemberIds,
            List<MemberAmount> memberAmounts,
            List<Long> rescueMemberIds
    ) {
    }

    public record MemberAmount(
            @NotNull Long memberId,
            @NotNull Long amount
    ) {
    }

    public record FeeStatusItem(
            String userName,
            Long amount,
            String status
    ) {
        public static FeeStatusItem from(MemberFee memberFee) {
            String status = "PAID".equals(memberFee.getStatus().name()) ? "COMPLETED" : memberFee.getStatus().name();
            return new FeeStatusItem(memberFee.getMeetingMember().getUser().getName(), memberFee.getAmount(), status);
        }
    }

    public record SettlementResponse(
            Long feeEventId,
            List<MemberAmount> memberFees
    ) {
    }
}
