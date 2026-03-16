package com.backend.domain.meeting.controller;

import com.backend.domain.meeting.dto.MeetingDto;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.global.auth.UserPrincipal;
import com.backend.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/meetings")
public class MeetingController {

    private final MeetingService meetingService;

    @PostMapping
    public ApiResponse<MeetingDto.CreateResponse> createMeeting(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MeetingDto.CreateRequest request
    ) {
        return ApiResponse.success(meetingService.createMeeting(principal.userId(), request), "모임이 생성되었습니다.");
    }

    @PatchMapping("/{meetingId}")
    public ApiResponse<Void> updateMeeting(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @Valid @RequestBody MeetingDto.UpdateRequest request
    ) {
        meetingService.updateMeeting(principal.userId(), meetingId, request);
        return ApiResponse.success(null, "모임 정보가 수정되었습니다.");
    }

    @GetMapping("/{meetingId}")
    public ApiResponse<MeetingDto.DetailResponse> getMeeting(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId
    ) {
        return ApiResponse.success(meetingService.getMeeting(principal.userId(), meetingId));
    }

    @PostMapping("/join")
    public ApiResponse<MeetingDto.JoinResponse> joinMeeting(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MeetingDto.JoinRequest request
    ) {
        return ApiResponse.success(meetingService.joinMeeting(principal.userId(), request.inviteCode()), "모임에 성공적으로 참여했습니다.");
    }

    @GetMapping
    public ApiResponse<List<MeetingDto.MeetingSummary>> getMyMeetings(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "3") int memberLimit
    ) {
        return ApiResponse.success(meetingService.getMyMeetings(principal.userId(), memberLimit));
    }

    @DeleteMapping("/{meetingId}")
    public ApiResponse<Void> deleteMeeting(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId
    ) {
        meetingService.deleteMeeting(principal.userId(), meetingId);
        return ApiResponse.success(null, "모임이 삭제되었습니다.");
    }

    @GetMapping("/{meetingId}/members")
    public ApiResponse<List<MeetingDto.MemberSummary>> getMembers(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId
    ) {
        return ApiResponse.success(meetingService.getMembers(principal.userId(), meetingId));
    }
}
