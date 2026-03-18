package com.backend.domain.meeting.dto.response;

public record MemberSummary(Long userId, String userName, String profileImg, String role) {
}
