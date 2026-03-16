package com.backend.domain.meeting.dto.request;

import jakarta.validation.constraints.NotBlank;

public record JoinRequest(@NotBlank String inviteCode) {
}
