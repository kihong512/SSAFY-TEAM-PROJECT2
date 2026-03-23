package com.backend.domain.fee.controller;

import com.backend.domain.fee.dto.request.PayRequest;
import com.backend.domain.fee.dto.request.SettlementRequest;
import com.backend.domain.fee.dto.response.FeeStatusItem;
import com.backend.domain.fee.dto.response.SettlementResponse;
import com.backend.domain.fee.service.FeeService;
import com.backend.global.auth.UserPrincipal;
import com.backend.global.response.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/meetings/{meetingId}")
public class FeeController {

    private final FeeService feeService;

    @GetMapping("/fees")
    public ApiResponse<List<FeeStatusItem>> getFees(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId
    ) {
        return ApiResponse.success(feeService.getFees(principal.userId(), meetingId));
    }

    @PostMapping("/settlements")
    public ApiResponse<SettlementResponse> createSettlement(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @Valid @RequestBody SettlementRequest request
    ) {
        return ApiResponse.success(feeService.createSettlement(principal.userId(), meetingId, request), "정산 요청이 생성되었습니다.");
    }

    @PatchMapping("/settlements/{feeEventId}/complete")
    public ApiResponse<Void> completeSettlement(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @PathVariable Long feeEventId
    ) {
        feeService.completeEvent(principal.userId(), meetingId, feeEventId);
        return ApiResponse.success(null, "정산 이벤트가 종료되었습니다.");
    }

    @PatchMapping("/settlements/{feeEventId}/members/{memberId}")
    public ApiResponse<Void> completeMemberSettlement(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @PathVariable Long feeEventId,
            @PathVariable Long memberId,
            @Valid @RequestBody PayRequest request
    ) {
        feeService.completeMember(principal.userId(), meetingId, feeEventId, memberId, request.getWithdrawalAccountNo());
        return ApiResponse.success(null, "해당 멤버의 정산이 완료 처리되었습니다.");
    }
}
