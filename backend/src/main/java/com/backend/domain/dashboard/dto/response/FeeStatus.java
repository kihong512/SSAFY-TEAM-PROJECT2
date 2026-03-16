package com.backend.domain.dashboard.dto.response;

import java.util.List;

public record FeeStatus(
        String meetingName,
        Integer totalMemberCount,
        Integer paidMemberCount,
        List<FeeMemberItem> members
) {
}
