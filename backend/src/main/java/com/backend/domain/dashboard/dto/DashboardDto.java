package com.backend.domain.dashboard.dto;

import java.util.List;

public final class DashboardDto {

    private DashboardDto() {
    }

    public record MeetingSummary(
            String meetingName,
            Long balance,
            String duesType,
            Long duesAmount
    ) {
    }

    public record ExpenseItem(
            String date,
            String categoryName,
            String merchantName,
            Long amount
    ) {
    }

    public record TimelineItem(
            Long postId,
            String title,
            String createdAt,
            String imageUrl
    ) {
    }

    public record FeeMemberItem(
            Long userId,
            String userName,
            String profileImg,
            String status
    ) {
    }

    public record FeeStatus(
            String meetingName,
            Integer totalMemberCount,
            Integer paidMemberCount,
            List<FeeMemberItem> members
    ) {
    }

    public record DashboardResponse(
            MeetingSummary meetingSummary,
            List<ExpenseItem> expenses,
            List<TimelineItem> timelines,
            FeeStatus feeStatus
    ) {
    }
}
