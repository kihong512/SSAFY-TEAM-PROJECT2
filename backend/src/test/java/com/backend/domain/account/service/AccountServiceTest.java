package com.backend.domain.account.service;

import com.backend.domain.account.dto.AccountDto;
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
import com.fasterxml.jackson.databind.ObjectMapper;
import com.backend.support.fixture.DomainFixtures;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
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
        // 준비: 인증된 출금 계좌와 사용자, SSAFY 성공 응답을 만든다.
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.verifiedAccount(10L, user);
        AccountDto.TransferRequest request = new AccountDto.TransferRequest("088", "9988776655443322", 50_000L, account.getAccountNo());
        SsafyApiClient.TransferResult result = new SsafyApiClient.TransferResult("TX-1", "20260316", "120000", 50_000L, 250_000L, "송금");

        when(accountRepository.findByAccountIdAndStatus(10L, "ACTIVE")).thenReturn(Optional.of(account));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(user.getUserKey(), account.getAccountNo(), "088", "9988776655443322", 50_000L, "송금"))
                .thenReturn(result);

        // 실행: 이체를 수행한다.
        accountService.transfer(1L, 10L, request);

        // 검증: 로컬 거래 저장과 알림 발송이 모두 호출되어야 한다.
        verify(accountTransactionService).saveTransferResult(10L, request, result);
        verify(notificationService).send(1L, "REMITTANCE", "송금 완료", "9988776655443322 계좌로 송금이 완료되었습니다.", "/account/transfer");
    }

    @Test
    void SSAFY_타임아웃이면_pending_transaction_저장을_요청한다() {
        // 준비: SSAFY 이체 호출이 타임아웃으로 실패하도록 설정한다.
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.verifiedAccount(10L, user);
        AccountDto.TransferRequest request = new AccountDto.TransferRequest("088", "9988776655443322", 50_000L, account.getAccountNo());

        when(accountRepository.findByAccountIdAndStatus(10L, "ACTIVE")).thenReturn(Optional.of(account));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(user.getUserKey(), account.getAccountNo(), "088", "9988776655443322", 50_000L, "송금"))
                .thenThrow(new SsafyApiException("TIMEOUT", "응답 지연"));

        // 실행 + 검증: 타임아웃 예외로 변환되고 pending 저장이 호출되어야 한다.
        assertThatThrownBy(() -> accountService.transfer(1L, 10L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.SSAFY_TIMEOUT);

        verify(accountTransactionService).savePendingTransaction(org.mockito.ArgumentMatchers.eq("TRANSFER"), org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void 외부이체_성공후_로컬저장이_실패하면_failed_transaction을_기록한다() {
        // 준비: SSAFY 호출은 성공하지만 로컬 저장 서비스가 실패하도록 만든다.
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.verifiedAccount(10L, user);
        AccountDto.TransferRequest request = new AccountDto.TransferRequest("088", "9988776655443322", 50_000L, account.getAccountNo());
        SsafyApiClient.TransferResult result = new SsafyApiClient.TransferResult("TX-1", "20260316", "120000", 50_000L, 250_000L, "송금");

        when(accountRepository.findByAccountIdAndStatus(10L, "ACTIVE")).thenReturn(Optional.of(account));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(user.getUserKey(), account.getAccountNo(), "088", "9988776655443322", 50_000L, "송금"))
                .thenReturn(result);
        doThrow(new RuntimeException("DB 오류")).when(accountTransactionService).saveTransferResult(10L, request, result);

        // 실행 + 검증: 로컬 저장 실패 예외로 변환되고 failed 저장이 호출되어야 한다.
        assertThatThrownBy(() -> accountService.transfer(1L, 10L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.LOCAL_SAVE_FAILED);

        verify(accountTransactionService).saveFailedTransaction(org.mockito.ArgumentMatchers.eq("TRANSFER"), org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.contains("DB 오류"));
    }
}
