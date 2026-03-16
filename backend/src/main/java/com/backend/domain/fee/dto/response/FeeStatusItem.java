package com.backend.domain.fee.dto.response;

import com.backend.domain.fee.entity.MemberFee;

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
