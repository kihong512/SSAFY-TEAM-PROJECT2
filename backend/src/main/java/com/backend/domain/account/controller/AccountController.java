package com.backend.domain.account.controller;

import com.backend.domain.account.dto.request.TransferRequest;
import com.backend.domain.account.dto.request.VerifyConfirmRequest;
import com.backend.domain.account.dto.response.AccountItem;
import com.backend.domain.account.dto.response.CalendarItem;
import com.backend.domain.account.dto.response.TransactionItem;
import com.backend.domain.account.service.AccountService;
import com.backend.global.auth.UserPrincipal;
import com.backend.global.response.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accountService;

    @GetMapping("/api/v1/accounts/{accountId}/transactions")
    public ApiResponse<List<TransactionItem>> getTransactions(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long accountId,
            @RequestParam String year,
            @RequestParam String month,
            @RequestParam(required = false) String transactionType,
            @RequestParam(required = false) String category
    ) {
        return ApiResponse.success(accountService.getTransactions(principal.userId(), accountId, year, month, transactionType, category));
    }

    @PostMapping("/api/v1/accounts/{accountId}/verify/send")
    public ApiResponse<Void> sendVerification(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long accountId
    ) {
        accountService.sendVerification(principal.userId(), accountId);
        return ApiResponse.success(null, "인증 코드가 발송되었습니다.");
    }

    @PostMapping("/api/v1/accounts/{accountId}/verify/confirm")
    public ApiResponse<Void> confirmVerification(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long accountId,
            @Valid @RequestBody VerifyConfirmRequest request
    ) {
        accountService.confirmVerification(principal.userId(), accountId, request);
        return ApiResponse.success(null, "계좌 인증에 성공했습니다.");
    }

    @PostMapping("/api/v1/accounts/{accountId}/transfer")
    public ApiResponse<Void> transfer(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long accountId,
            @Valid @RequestBody TransferRequest request
    ) {
        accountService.transfer(principal.userId(), accountId, request);
        return ApiResponse.success(null, "이체가 완료되었습니다.");
    }

    @GetMapping("/api/v1/accounts/me")
    public ApiResponse<List<AccountItem>> getMyAccounts(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success(accountService.getMyAccounts(principal.userId()));
    }

    @GetMapping("/api/v1/meetings/{meetingId}/account/transactions")
    public ApiResponse<List<TransactionItem>> getMeetingTransactions(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @RequestParam String year,
            @RequestParam String month,
            @RequestParam(required = false) String transactionType,
            @RequestParam(required = false) String category
    ) {
        return ApiResponse.success(accountService.getMeetingTransactions(principal.userId(), meetingId, year, month, transactionType, category));
    }

    @GetMapping("/api/v1/meetings/{meetingId}/account/transactions/calendar")
    public ApiResponse<List<CalendarItem>> getMeetingCalendar(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @RequestParam String year,
            @RequestParam String month
    ) {
        return ApiResponse.success(accountService.getMeetingCalendar(principal.userId(), meetingId, year, month));
    }
}
