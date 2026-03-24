package com.backend.domain.meeting.dto.response;

import java.util.List;

public record DetailResponse(String title, String inviteCode, String accountNo, List<MemberSummary> members) {
}
