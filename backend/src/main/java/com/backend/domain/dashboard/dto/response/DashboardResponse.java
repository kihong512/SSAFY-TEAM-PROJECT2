package com.backend.domain.dashboard.dto.response;

import java.util.List;

public record DashboardResponse(
        MeetingSummary meetingSummary,
        List<ExpenseItem> expenses,
        List<TimelineItem> timelines,
        FeeStatus feeStatus
) {
}
