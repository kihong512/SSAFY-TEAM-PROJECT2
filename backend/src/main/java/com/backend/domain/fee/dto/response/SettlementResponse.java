package com.backend.domain.fee.dto.response;

import java.util.List;

public record SettlementResponse(
        Long feeEventId,
        List<MemberAmount> memberFees
) {
}
