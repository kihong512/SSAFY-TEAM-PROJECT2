package com.backend.domain.meeting.dto.response;

import java.util.List;

public record DetailResponse(String title, String inviteCode, List<MemberSummary> members) {
}
