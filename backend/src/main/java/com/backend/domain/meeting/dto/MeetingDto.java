package com.backend.domain.meeting.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public final class MeetingDto {

    private MeetingDto() {
    }

    public record CreateRequest(
            @NotBlank String title,
            String description,
            String coverImg,
            Long duesAmount,
            @Min(1) @Max(31) Integer duesDay,
            Double lateInterestRate,
            @NotNull Long meetingAccountId
    ) {
    }

    public record UpdateRequest(
            @NotBlank String title,
            String description,
            String coverImg,
            Long duesAmount,
            @Min(1) @Max(31) Integer duesDay,
            Double lateInterestRate,
            @NotNull Long meetingAccountId
    ) {
    }

    public record JoinRequest(@NotBlank String inviteCode) {
    }

    public record CreateResponse(Long meetingId, String inviteCode) {
    }

    public record JoinResponse(Long meetingId) {
    }

    public record MemberSummary(Long userId, String userName, String profileImg, String role) {
    }

    public record DetailResponse(String title, String inviteCode, List<MemberSummary> members) {
    }

    public record MemberPreview(Long userId, String userName, String profileImg) {
    }

    public record MeetingSummary(
            Long meetingId,
            String title,
            Long balance,
            List<MemberPreview> members,
            Integer remainingMemberCount,
            String role
    ) {
    }
}
