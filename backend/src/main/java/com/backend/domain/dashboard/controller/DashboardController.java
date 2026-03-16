package com.backend.domain.dashboard.controller;

import com.backend.domain.dashboard.dto.response.DashboardResponse;
import com.backend.domain.dashboard.service.DashboardService;
import com.backend.global.auth.UserPrincipal;
import com.backend.global.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/meetings/{meetingId}/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping
    public ApiResponse<DashboardResponse> getDashboard(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @RequestParam(defaultValue = "5") int memberLimit
    ) {
        return ApiResponse.success(dashboardService.getDashboard(principal.userId(), meetingId, memberLimit));
    }
}
