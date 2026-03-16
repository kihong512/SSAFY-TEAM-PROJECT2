package com.backend.domain.autotransfer.controller;

import com.backend.domain.autotransfer.dto.request.CreateRequest;
import com.backend.domain.autotransfer.dto.response.AutoTransferItem;
import com.backend.domain.autotransfer.dto.response.CreateResponse;
import com.backend.domain.autotransfer.service.AutoTransferService;
import com.backend.global.auth.UserPrincipal;
import com.backend.global.response.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/auto-transfers")
public class AutoTransferController {

    private final AutoTransferService autoTransferService;

    @GetMapping
    public ApiResponse<List<AutoTransferItem>> getAutoTransfers(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ApiResponse.success(autoTransferService.getMyAutoTransfers(principal.userId()));
    }

    @PostMapping
    public ApiResponse<CreateResponse> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateRequest request
    ) {
        return ApiResponse.success(autoTransferService.create(principal.userId(), request), "자동 이체 설정이 완료되었습니다.");
    }

    @DeleteMapping("/{autoTransferId}")
    public ApiResponse<Void> cancel(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long autoTransferId
    ) {
        autoTransferService.cancel(principal.userId(), autoTransferId);
        return ApiResponse.success(null, "자동 이체가 해제되었습니다.");
    }
}
