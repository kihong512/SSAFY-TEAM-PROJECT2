package com.backend.domain.account.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.global.ssafy.SsafyApiException;
import com.backend.support.fixture.DomainFixtures;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AccountServiceTest {

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private AccountTransactionRepository accountTransactionRepository;

    @Mock
    private AccountTransactionService accountTransactionService;

    @Mock
    private UserQueryService userQueryService;

    @Mock
    private MeetingService meetingService;

    @Mock
    private NotificationService notificationService;

    @Mock
    private SsafyApiClient ssafyApiClient;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private AccountService accountService;

    @Test
    void 이체가_성공하면_로컬거래를_저장하고_알림을_남긴다() {
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.verifiedAccount(10L, user);
        com.backend.domain.account.dto.request.TransferRequest request =
                new com.backend.domain.account.dto.request.TransferRequest("088", "9988776655443322", 50_000L, account.getAccountNo());
        SsafyApiClient.TransferResult result =
                new SsafyApiClient.TransferResult("TX-1", "20260316", "120000", 50_000L, 250_000L, "TEST");

        when(accountRepository.findByAccountIdAndStatusWithUser(10L, "ACTIVE")).thenReturn(Optional.of(account));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(eq(user.getUserKey()), eq(account.getAccountNo()), eq("088"), eq("9988776655443322"), eq(50_000L), anyString()))
                .thenReturn(result);

        accountService.transfer(1L, 10L, request);

        verify(accountTransactionService).saveTransferResult(10L, request, result);
        verify(notificationService).send(eq(1L), eq("REMITTANCE"), anyString(), anyString(), eq("/account/transfer"));
    }

    @Test
    void SSAFY_타임아웃이면_pending_transaction_저장을_요청한다() {
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.verifiedAccount(10L, user);
        com.backend.domain.account.dto.request.TransferRequest request =
                new com.backend.domain.account.dto.request.TransferRequest("088", "9988776655443322", 50_000L, account.getAccountNo());

        when(accountRepository.findByAccountIdAndStatusWithUser(10L, "ACTIVE")).thenReturn(Optional.of(account));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(eq(user.getUserKey()), eq(account.getAccountNo()), eq("088"), eq("9988776655443322"), eq(50_000L), anyString()))
                .thenThrow(new SsafyApiException("TIMEOUT", "응답 지연"));

        assertThatThrownBy(() -> accountService.transfer(1L, 10L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.SSAFY_TIMEOUT);

        verify(accountTransactionService).savePendingTransaction(eq("TRANSFER"), anyString());
    }

    @Test
    void 외부이체_성공후_로컬저장이_실패하면_failed_transaction을_기록한다() {
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.verifiedAccount(10L, user);
        com.backend.domain.account.dto.request.TransferRequest request =
                new com.backend.domain.account.dto.request.TransferRequest("088", "9988776655443322", 50_000L, account.getAccountNo());
        SsafyApiClient.TransferResult result =
                new SsafyApiClient.TransferResult("TX-1", "20260316", "120000", 50_000L, 250_000L, "TEST");

        when(accountRepository.findByAccountIdAndStatusWithUser(10L, "ACTIVE")).thenReturn(Optional.of(account));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(eq(user.getUserKey()), eq(account.getAccountNo()), eq("088"), eq("9988776655443322"), eq(50_000L), anyString()))
                .thenReturn(result);
        doThrow(new RuntimeException("DB 오류")).when(accountTransactionService).saveTransferResult(10L, request, result);

        assertThatThrownBy(() -> accountService.transfer(1L, 10L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.LOCAL_SAVE_FAILED);

        verify(accountTransactionService).saveFailedTransaction(eq("TRANSFER"), anyString(), anyString(), anyString());
    }
}
