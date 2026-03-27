package com.backend.domain.account.service;

import com.backend.domain.account.dto.request.TransferRequest;
import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import com.backend.domain.account.entity.AccountType;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.repository.MeetingRepository;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.domain.timeline.entity.PostStatus;
import com.backend.domain.timeline.entity.TimelinePost;
import com.backend.domain.timeline.repository.TimelinePostRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.global.ssafy.SsafyApiException;
import com.backend.global.ssafy.SsafyProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.lang.reflect.Method;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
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
    private TimelinePostRepository timelinePostRepository;

    @Mock
    private SsafyApiClient ssafyApiClient;

    @Mock
    private SsafyProperties ssafyProperties;

    @Mock
    private ApplicationEventPublisher applicationEventPublisher;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private AccountService accountService;

    @Test
    void 상점_결제_타임라인_이벤트는_transfer_트랜잭션_커밋_후_실행되도록_트랜잭션_경계를_가진다() throws Exception {
        Method transferMethod = AccountService.class.getMethod("transfer", Long.class, Long.class, TransferRequest.class);

        assertThat(transferMethod.getAnnotation(Transactional.class)).isNotNull();
    }

    @Test
    void 일반_송금은_소유_계좌번호로_정규화해_저장한다() {
        User user = createUser(1L, "user-key", "테스트 사용자");
        Account account = createAccount(user, 10L, "123456789012", AccountType.PERSONAL);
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
                eq("user-key"),
                eq("123456789012"),
                eq("088"),
                eq("9988776655443322"),
                eq(50_000L),
                anyString()
        )).thenReturn(result);

        accountService.transfer(1L, 10L, request);

        ArgumentCaptor<TransferRequest> requestCaptor = ArgumentCaptor.forClass(TransferRequest.class);
        verify(accountTransactionService).saveTransferResult(eq(10L), requestCaptor.capture(), eq(result), eq("테스트 사용자"));

        TransferRequest normalizedRequest = requestCaptor.getValue();
        assertThat(normalizedRequest.withdrawalAccountNo()).isEqualTo("123456789012");
        assertThat(normalizedRequest.depositAccountNo()).isEqualTo("9988776655443322");
        assertThat(normalizedRequest.transactionBalance()).isEqualTo(50_000L);

        verify(applicationEventPublisher, never()).publishEvent(any());
        verify(notificationService).send(
                1L,
                "REMITTANCE",
                "송금 완료",
                "9988776655443322 계좌로 송금이 완료되었습니다.",
                "/account/transfer"
        );
    }

    @Test
    void 상점_결제_이체가_모임_계좌에서_나가면_타임라인_이벤트를_발행한다() {
        User user = createUser(1L, "user-key", "테스트 사용자");
        Account meetingAccount = createAccount(user, 10L, "123456789012", AccountType.MEETING);
        Meeting meeting = mock(Meeting.class);
        when(meeting.getMeetingId()).thenReturn(77L);

        TransferRequest request = new TransferRequest(
                "001",
                "0019119232780315",
                15_000L,
                "9999888877776666",
                "2D 일반 1인",
                "CGV",
                "관광"
        );
        SsafyApiClient.TransferResult result =
                new SsafyApiClient.TransferResult("TX-77", "20260327", "104400", 15_000L, 285_000L, "TEST");

        when(accountRepository.findByAccountIdAndStatusWithUser(10L, "ACTIVE")).thenReturn(Optional.of(meetingAccount));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(
                eq("user-key"),
                eq("123456789012"),
                eq("001"),
                eq("0019119232780315"),
                eq(15_000L),
                anyString()
        )).thenReturn(result);
        when(meetingRepository.findByMeetingAccountAccountIdAndStatus(10L, "ACTIVE")).thenReturn(Optional.of(meeting));

        accountService.transfer(1L, 10L, request);

        verify(applicationEventPublisher).publishEvent(
                new MerchantTransferCompletedEvent(77L, 1L, "TX-77", 15_000L, "CGV", "0019119232780315")
        );
        verify(notificationService).send(
                1L,
                "MERCHANT_PAYMENT",
                "\uACB0\uC81C \uC644\uB8CC",
                "CGV \uB300\uC804\uD0C4\uBC29 \uACB0\uC81C\uAC00 \uC644\uB8CC\uB418\uC5C8\uC2B5\uB2C8\uB2E4.",
                "/groups/77/expenses"
        );
        verify(notificationService, never()).send(
                eq(1L),
                eq("REMITTANCE"),
                anyString(),
                anyString(),
                anyString()
        );
    }

    @Test
    void 허용되지_않은_가맹점_계좌_조합이면_타임라인_이벤트를_발행하지_않는다() {
        User user = createUser(1L, "user-key", "테스트 사용자");
        Account meetingAccount = createAccount(user, 10L, "123456789012", AccountType.MEETING);
        TransferRequest request = new TransferRequest(
                "001",
                "9999999999999999",
                15_000L,
                "9999888877776666",
                "직접 입력 상품",
                "CGV",
                "관광"
        );
        SsafyApiClient.TransferResult result =
                new SsafyApiClient.TransferResult("TX-88", "20260327", "104400", 15_000L, 285_000L, "TEST");

        when(accountRepository.findByAccountIdAndStatusWithUser(10L, "ACTIVE")).thenReturn(Optional.of(meetingAccount));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(
                eq("user-key"),
                eq("123456789012"),
                eq("001"),
                eq("9999999999999999"),
                eq(15_000L),
                anyString()
        )).thenReturn(result);

        accountService.transfer(1L, 10L, request);

        verify(applicationEventPublisher, never()).publishEvent(any());
    }

    @Test
    void SSAFY_타임아웃이면_pending_transaction을_저장한다() {
        User user = createUser(1L, "user-key", "테스트 사용자");
        Account account = createAccount(user, 10L, "123456789012", AccountType.PERSONAL);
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
                eq("user-key"),
                eq("123456789012"),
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
        User user = createUser(1L, "user-key", "테스트 사용자");
        Account account = createAccount(user, 10L, "123456789012", AccountType.PERSONAL);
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
                eq("user-key"),
                eq("123456789012"),
                eq("088"),
                eq("9988776655443322"),
                eq(50_000L),
                anyString()
        )).thenReturn(result);
        doThrow(new RuntimeException("DB 저장 실패"))
                .when(accountTransactionService)
                .saveTransferResult(eq(10L), any(TransferRequest.class), eq(result), eq("테스트 사용자"));

        assertThatThrownBy(() -> accountService.transfer(1L, 10L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.LOCAL_SAVE_FAILED);

        verify(accountTransactionService).saveFailedTransaction(eq("TRANSFER"), anyString(), anyString(), anyString());
    }

    @Test
    void 상점_결제라도_개인_계좌에서_출금하면_타임라인_이벤트를_발행하지_않는다() {
        User user = createUser(1L, "user-key", "test-user");
        Account personalAccount = createAccount(user, 10L, "123456789012", AccountType.PERSONAL);
        TransferRequest request = new TransferRequest(
                "001",
                "0019119232780315",
                15_000L,
                "9999888877776666",
                "merchant-product",
                "CGV",
                "travel"
        );
        SsafyApiClient.TransferResult result =
                new SsafyApiClient.TransferResult("TX-99", "20260327", "104400", 15_000L, 285_000L, "TEST");

        when(accountRepository.findByAccountIdAndStatusWithUser(10L, "ACTIVE")).thenReturn(Optional.of(personalAccount));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.transfer(
                eq("user-key"),
                eq("123456789012"),
                eq("001"),
                eq("0019119232780315"),
                eq(15_000L),
                anyString()
        )).thenReturn(result);
        when(meetingRepository.findByMeetingAccountAccountIdAndStatus(10L, "ACTIVE")).thenReturn(Optional.empty());

        accountService.transfer(1L, 10L, request);

        verify(applicationEventPublisher, never()).publishEvent(any());
    }

    @Test
    void getMeetingTransactions_returns_timeline_status_when_linked_post_exists() {
        Meeting meeting = mock(Meeting.class);
        User user = createUser(1L, "user-key", "test-user");
        Account meetingAccount = createAccount(user, 10L, "123456789012", AccountType.MEETING);
        AccountTransaction transaction = mock(AccountTransaction.class);
        TimelinePost timelinePost = mock(TimelinePost.class);

        when(meeting.getMeetingAccount()).thenReturn(meetingAccount);
        when(meetingService.ensureActiveMember(1L, 77L)).thenReturn(meeting);
        when(accountTransactionRepository.findByAccountAndYearMonth(meetingAccount, "202603"))
                .thenReturn(java.util.List.of(transaction));
        when(transaction.getTransactionType()).thenReturn("2");
        when(transaction.getCategoryName()).thenReturn("관광");
        when(transaction.getTransactionUniqueNo()).thenReturn("TX-LINKED");
        when(transaction.getTransactionDate()).thenReturn("20260327");
        when(transaction.getTransactionTime()).thenReturn("190000");
        when(transaction.getTransactionSummary()).thenReturn("2D 일반 1인");
        when(transaction.getTransactionBalance()).thenReturn(15_000L);
        when(transaction.getTransactionAfterBalance()).thenReturn(285_000L);
        when(transaction.getMerchantName()).thenReturn("CGV 대전탄방");
        when(timelinePost.getTransactionUniqueNo()).thenReturn("TX-LINKED");
        when(timelinePost.getStatus()).thenReturn(PostStatus.PUBLISHED);
        when(timelinePostRepository.findAllByMeetingMeetingIdAndTransactionUniqueNoIn(77L, java.util.List.of("TX-LINKED")))
                .thenReturn(java.util.List.of(timelinePost));

        var items = accountService.getMeetingTransactions(1L, 77L, "2026", "03", null, null);

        assertThat(items).hasSize(1);
        assertThat(items.get(0).transactionUniqueNo()).isEqualTo("TX-LINKED");
        assertThat(items.get(0).timelineStatus()).isEqualTo("PUBLISHED");
    }

    private User createUser(Long userId, String userKey, String name) {
        User user = mock(User.class);
        when(user.getUserId()).thenReturn(userId);
        when(user.getUserKey()).thenReturn(userKey);
        when(user.getName()).thenReturn(name);
        return user;
    }

    private Account createAccount(User user, Long accountId, String accountNo, AccountType accountType) {
        Account account = mock(Account.class);
        when(account.getUser()).thenReturn(user);
        when(account.getAccountId()).thenReturn(accountId);
        when(account.getAccountNo()).thenReturn(accountNo);
        when(account.getAccountType()).thenReturn(accountType);
        return account;
    }
}
