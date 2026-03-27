package com.backend.domain.account.service;

import com.backend.domain.account.dto.request.TransferRequest;
import com.backend.domain.account.entity.Account;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.domain.meeting.repository.MeetingRepository;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.global.ssafy.SsafyApiException;
import com.backend.global.ssafy.SsafyProperties;
import com.backend.support.fixture.DomainFixtures;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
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
    private MeetingRepository meetingRepository;

    @Mock
    private MeetingService meetingService;

    @Mock
    private NotificationService notificationService;

    @Mock
    private SsafyApiClient ssafyApiClient;

    @Mock
    private SsafyProperties ssafyProperties;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private AccountService accountService;

    @Test
    void 이체가_성공하면_소유_계좌번호로_송금하고_정규화된_요청을_저장한다() {
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.account(10L, user);
        TransferRequest request = new TransferRequest(
                "088",
                "9988776655443322",
                50_000L,
                "9999888877776666",
                "2D 일반 2인",
                "CGV",
                "관광"
        );
        SsafyApiClient.TransferResult result =
                new SsafyApiClient.TransferResult("TX-1", "20260316", "120000", 50_000L, 250_000L, "TEST");

        when(accountRepository.findByAccountIdAndStatusWithUser(10L, "ACTIVE")).thenReturn(Optional.of(account));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(
                eq(user.getUserKey()),
                eq(account.getAccountNo()),
                eq("088"),
                eq("9988776655443322"),
                eq(50_000L),
                anyString()
        )).thenReturn(result);

        accountService.transfer(1L, 10L, request);

        verify(ssafyApiClient).transfer(
                eq(user.getUserKey()),
                eq(account.getAccountNo()),
                eq("088"),
                eq("9988776655443322"),
                eq(50_000L),
                anyString()
        );

        ArgumentCaptor<TransferRequest> requestCaptor = ArgumentCaptor.forClass(TransferRequest.class);
        verify(accountTransactionService).saveTransferResult(eq(10L), requestCaptor.capture(), eq(result), eq(user.getName()));

        TransferRequest normalizedRequest = requestCaptor.getValue();
        assertThat(normalizedRequest.withdrawalAccountNo()).isEqualTo(account.getAccountNo());
        assertThat(normalizedRequest.depositAccountNo()).isEqualTo(request.depositAccountNo());
        assertThat(normalizedRequest.transactionSummary()).isEqualTo("2D 일반 2인");
        assertThat(normalizedRequest.merchantName()).isEqualTo("CGV");
        assertThat(normalizedRequest.categoryName()).isEqualTo("관광");

        verify(notificationService).send(eq(1L), eq("REMITTANCE"), anyString(), anyString(), eq("/account/transfer"));
    }

    @Test
    void SSAFY_타임아웃이면_pending_transaction을_저장한다() {
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.account(10L, user);
        TransferRequest request = new TransferRequest(
                "088",
                "9988776655443322",
                50_000L,
                "9999888877776666",
                null,
                null,
                null
        );

        when(accountRepository.findByAccountIdAndStatusWithUser(10L, "ACTIVE")).thenReturn(Optional.of(account));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(
                eq(user.getUserKey()),
                eq(account.getAccountNo()),
                eq("088"),
                eq("9988776655443322"),
                eq(50_000L),
                anyString()
        )).thenThrow(new SsafyApiException("TIMEOUT", "응답 지연"));

        assertThatThrownBy(() -> accountService.transfer(1L, 10L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.SSAFY_TIMEOUT);

        verify(accountTransactionService).savePendingTransaction(eq("TRANSFER"), anyString());
    }

    @Test
    void 로컬_저장에_실패하면_failed_transaction을_기록한다() {
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.account(10L, user);
        TransferRequest request = new TransferRequest(
                "088",
                "9988776655443322",
                50_000L,
                "9999888877776666",
                null,
                null,
                null
        );
        SsafyApiClient.TransferResult result =
                new SsafyApiClient.TransferResult("TX-1", "20260316", "120000", 50_000L, 250_000L, "TEST");

        when(accountRepository.findByAccountIdAndStatusWithUser(10L, "ACTIVE")).thenReturn(Optional.of(account));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(
                eq(user.getUserKey()),
                eq(account.getAccountNo()),
                eq("088"),
                eq("9988776655443322"),
                eq(50_000L),
                anyString()
        )).thenReturn(result);
        doThrow(new RuntimeException("DB 저장 실패"))
                .when(accountTransactionService)
                .saveTransferResult(eq(10L), any(TransferRequest.class), eq(result), eq(user.getName()));

        assertThatThrownBy(() -> accountService.transfer(1L, 10L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.LOCAL_SAVE_FAILED);

        verify(accountTransactionService).saveFailedTransaction(eq("TRANSFER"), anyString(), anyString(), anyString());
    }

    @Test
    void 계좌_동기화시_조회된_계좌가_있으면_바로_저장한다() {
        Long userId = 1L;
        String userKey = "user-key";
        User user = DomainFixtures.user(userId);

        SsafyApiClient.DemandDepositAccountItem mockAccount = new SsafyApiClient.DemandDepositAccountItem(
                "1234567890",
                "001",
                "SSAFY은행",
                "기본 계좌",
                100000L,
                "20251231"
        );

        when(userQueryService.getByIdOrThrow(userId)).thenReturn(user);
        when(ssafyApiClient.inquireDemandDepositAccountList(userKey)).thenReturn(List.of(mockAccount));
        when(accountRepository.existsByAccountNoAndStatus(mockAccount.accountNo(), "ACTIVE")).thenReturn(false);

        accountService.syncUserAccounts(userId, userKey);

        ArgumentCaptor<Account> accountCaptor = ArgumentCaptor.forClass(Account.class);
        verify(accountRepository).save(accountCaptor.capture());

        Account savedAccount = accountCaptor.getValue();
        assertThat(savedAccount.getAccountNo()).isEqualTo(mockAccount.accountNo());
        assertThat(savedAccount.getAccountName()).isEqualTo("기본 계좌");
    }

    @Test
    void 계좌_동기화시_계좌가_없으면_기본_계좌를_개설한_뒤_저장한다() {
        Long userId = 1L;
        String userKey = "user-key";
        User user = DomainFixtures.user(userId);

        SsafyApiClient.DemandDepositAccountItem mockAccount = new SsafyApiClient.DemandDepositAccountItem(
                "1234567890",
                "001",
                "SSAFY은행",
                "기본계좌생성",
                0L,
                "20291231"
        );

        when(userQueryService.getByIdOrThrow(userId)).thenReturn(user);
        when(ssafyProperties.defaultAccountTypeId()).thenReturn("DEFAULT");
        when(ssafyApiClient.inquireDemandDepositAccountList(userKey))
                .thenReturn(List.of())
                .thenReturn(List.of(mockAccount));
        when(accountRepository.existsByAccountNoAndStatus(mockAccount.accountNo(), "ACTIVE")).thenReturn(false);

        accountService.syncUserAccounts(userId, userKey);

        verify(ssafyApiClient).createDemandDepositAccount(eq(userKey), eq("DEFAULT"));
        verify(ssafyApiClient).deposit(eq(userKey), eq(mockAccount.accountNo()), eq(1_000_000L), eq("초기 지급금"));

        ArgumentCaptor<Account> accountCaptor = ArgumentCaptor.forClass(Account.class);
        verify(accountRepository).save(accountCaptor.capture());

        Account savedAccount = accountCaptor.getValue();
        assertThat(savedAccount.getAccountNo()).isEqualTo(mockAccount.accountNo());
        assertThat(savedAccount.getAccountName()).isEqualTo("기본계좌생성");
    }
}
