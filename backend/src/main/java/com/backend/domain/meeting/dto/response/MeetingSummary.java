package com.backend.domain.meeting.dto.response;

import java.util.List;

public record MeetingSummary(
        Long meetingId,
        String title,
        Long balance,
        List<MemberPreview> members,
        Integer remainingMemberCount,
        String role,
        String accountNo
) {
}
