package com.backend.domain.dashboard.dto.response;

public record MeetingSummary(
        String meetingName,
        Long balance,
        String duesType,
        Long duesAmount,
        String accountNo
) {
}
