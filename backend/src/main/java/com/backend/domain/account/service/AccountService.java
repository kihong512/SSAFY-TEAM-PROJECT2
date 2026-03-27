package com.backend.domain.account.service;

import com.backend.domain.account.dto.request.TransferRequest;
import com.backend.domain.account.dto.response.AccountItem;
import com.backend.domain.account.dto.response.CalendarItem;
import com.backend.domain.account.dto.response.TransactionItem;
import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import com.backend.domain.account.entity.AccountType;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.domain.account.support.MerchantTransferPresetResolver;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.repository.MeetingRepository;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.domain.timeline.entity.TimelinePost;
import com.backend.domain.timeline.repository.TimelinePostRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.SsafyProperties;
import com.backend.global.ssafy.dto.RecoveryPayloads;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.global.ssafy.SsafyApiException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AccountService {

    private static final String SUPPORTED_MERCHANT_BANK_CODE = "001";
    private static final Set<String> SUPPORTED_MERCHANT_ACCOUNT_NOS = Set.of(
            "0019119232780315",
            "카페", "0010592825080703",
            "음식점", "0015194330678510",
            "방탈출", "0016063852355059"
    );

    private static final Set<String> SUPPORTED_MERCHANT_TRANSFER_ACCOUNT_NOS = Set.of(
            "0019119232780315",
            "0010592825080703",
            "0015194330678510",
            "0016063852355059"
    );

    private final AccountRepository accountRepository;
    private final AccountTransactionRepository accountTransactionRepository;
    private final AccountTransactionService accountTransactionService;
    private final UserQueryService userQueryService;
    private final MeetingRepository meetingRepository;
    private final MeetingService meetingService;
    private final NotificationService notificationService;
    private final TimelinePostRepository timelinePostRepository;
    private final SsafyApiClient ssafyApiClient;
    private final SsafyProperties ssafyProperties;
    private final ObjectMapper objectMapper;
    private final ApplicationEventPublisher applicationEventPublisher;

    @Transactional(readOnly = true)
    public List<AccountItem> getMyAccounts(Long userId) {
        List<Account> accounts = accountRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE");

        List<Long> meetingAccountIds = accounts.stream()
                .filter(a -> a.getAccountType() == AccountType.MEETING)
                .map(Account::getAccountId)
                .toList();

        Map<Long, String> meetingNameMap = meetingAccountIds.isEmpty()
                ? Map.of()
                : meetingRepository.findAllByMeetingAccountAccountIdInAndStatus(meetingAccountIds, "ACTIVE")
                        .stream()
                        .collect(Collectors.toMap(
                                m -> m.getMeetingAccount().getAccountId(),
                                Meeting::getTitle
                        ));

        return accounts.stream()
                .map(a -> AccountItem.from(a, meetingNameMap.get(a.getAccountId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TransactionItem> getTransactions(Long userId, Long accountId, String year, String month, String transactionType, String category) {
        getOwnedAccount(userId, accountId);
        return accountTransactionRepository.searchUserTransactions(userId, accountId, year + month, transactionType, category)
                .stream()
                .map(TransactionItem::from)
                .toList();
    }

    @Transactional
    public void transfer(Long userId, Long accountId, TransferRequest request) {
        Account ownedAccount = getOwnedAccount(userId, accountId);
        TransferRequest normalizedRequest = new TransferRequest(
                request.depositBankCode(),
                request.depositAccountNo(),
                request.transactionBalance(),
                ownedAccount.getAccountNo(),
                request.transactionSummary(),
                request.merchantName(),
                request.categoryName()
        );
        User user = userQueryService.getByIdOrThrow(userId);
        SsafyApiClient.TransferResult result = null;
        try {
            result = ssafyApiClient.transfer(
                    user.getUserKey(),
                    normalizedRequest.withdrawalAccountNo(),
                    normalizedRequest.depositBankCode(),
                    normalizedRequest.depositAccountNo(),
                    normalizedRequest.transactionBalance(),
                    "송금"
            );
            Long depositUserId = accountTransactionService.saveTransferResult(accountId, normalizedRequest, result, user.getName());
            Optional<Meeting> merchantTransferMeeting = findMerchantTransferMeeting(ownedAccount, normalizedRequest, result);
            publishMerchantTransferTimelineEvent(ownedAccount, userId, normalizedRequest, result, merchantTransferMeeting);
            sendTransferCompletionNotification(userId, normalizedRequest, merchantTransferMeeting);
            if (depositUserId != null) {
                notificationService.send(depositUserId, "REMITTANCE", "입금 알림",
                        normalizedRequest.withdrawalAccountNo() + " 계좌에서 " + normalizedRequest.transactionBalance() + "원이 입금되었습니다.", "/account");
            }
        } catch (SsafyApiException e) {
            if ("TIMEOUT".equalsIgnoreCase(e.getCode())) {
                accountTransactionService.savePendingTransaction(
                        "TRANSFER",
                        safeJson(new RecoveryPayloads.TransferRecoveryRequest(accountId, normalizedRequest))
                );
            }
            throw mapSsafyException(e);
        } catch (Exception e) {
            accountTransactionService.saveFailedTransaction(
                    "TRANSFER",
                    safeJson(result),
                    safeJson(new RecoveryPayloads.TransferRecoveryRequest(accountId, normalizedRequest)),
                    e.getMessage()
            );
            throw new BusinessException(ErrorCode.LOCAL_SAVE_FAILED, "외부 거래 성공 후 로컬 저장에 실패했습니다.");
        }
    }

    @Transactional(readOnly = true)
    public List<TransactionItem> getMeetingTransactions(Long userId, Long meetingId, String year, String month, String transactionType, String category) {
        Meeting meeting = meetingService.ensureActiveMember(userId, meetingId);
        Account meetingAccount = meeting.getMeetingAccount();
        if (meetingAccount == null) {
            throw new BusinessException(ErrorCode.MEETING_ACCOUNT_REQUIRED);
        }
        List<AccountTransaction> transactions = accountTransactionRepository.findByAccountAndYearMonth(meetingAccount, year + month)
                .stream()
                .filter(transaction -> transactionType == null || transactionType.equals(transaction.getTransactionType()))
                .filter(transaction -> category == null || category.equals(transaction.getCategoryName()))
                .toList();

        Map<String, String> timelineStatusByTransactionUniqueNo = getTimelineStatusByTransactionUniqueNo(
                meetingId,
                transactions
        );

        return transactions.stream()
                .map(transaction -> TransactionItem.from(
                        transaction,
                        timelineStatusByTransactionUniqueNo.get(transaction.getTransactionUniqueNo())
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CalendarItem> getMeetingCalendar(Long userId, Long meetingId, String year, String month) {
        Meeting meeting = meetingService.ensureActiveMember(userId, meetingId);
        Account meetingAccount = meeting.getMeetingAccount();
        if (meetingAccount == null) {
            throw new BusinessException(ErrorCode.MEETING_ACCOUNT_REQUIRED);
        }
        Map<String, long[]> bucket = new LinkedHashMap<>();
        for (AccountTransaction transaction : accountTransactionRepository.findByAccountAndYearMonth(meetingAccount, year + month)) {
            String date = transaction.getTransactionDate().substring(0, 4) + "-"
                    + transaction.getTransactionDate().substring(4, 6) + "-"
                    + transaction.getTransactionDate().substring(6, 8);
            long[] amounts = bucket.computeIfAbsent(date, key -> new long[]{0L, 0L});
            if ("1".equals(transaction.getTransactionType())) {
                amounts[0] += transaction.getTransactionBalance();
            } else {
                amounts[1] += transaction.getTransactionBalance();
            }
        }
        List<CalendarItem> items = new ArrayList<>();
        bucket.forEach((date, amounts) -> items.add(new CalendarItem(date, amounts[0], amounts[1])));
        return items;
    }

    public void syncMeetingBalances() {
        // 모임 계좌 잔액 캐시를 주기적으로 SSAFY와 동기화한다.
        List<Account> accounts = accountRepository.findAllByStatusWithUser("ACTIVE");
        for (Account account : accounts) {
            try {
                Long balance = ssafyApiClient.fetchBalance(account.getUser().getUserKey(), account.getAccountNo());
                accountTransactionService.updateAccountBalance(account.getAccountId(), balance);
            } catch (SsafyApiException ignored) {
                // 동기화 실패는 다음 주기로 넘긴다.
            }
        }
    }

    @Transactional
    public void syncUserAccounts(Long userId, String userKey) {
        log.info("syncUserAccounts 시작: userId={}, userKey={}", userId, userKey);
        User user = userQueryService.getByIdOrThrow(userId);
        List<SsafyApiClient.DemandDepositAccountItem> ssafyAccounts = ssafyApiClient.inquireDemandDepositAccountList(userKey);
        log.info("조회된 SSAFY 계좌 수: {}", ssafyAccounts.size());

        // SSAFY에 계좌가 아예 없는 경우, 기본 계좌 하나를 개설해줌
        if (ssafyAccounts.isEmpty()) {
            log.info("계좌가 없어 생성을 시도합니다. accountTypeId={}", ssafyProperties.defaultAccountTypeId());
            String newAccountNo = ssafyApiClient.createDemandDepositAccount(userKey, ssafyProperties.defaultAccountTypeId());
            ssafyApiClient.deposit(userKey, newAccountNo, 1_000_000L, "초기 지급금");
            ssafyAccounts = ssafyApiClient.inquireDemandDepositAccountList(userKey);
            log.info("생성 후 재조회된 계좌 수: {}", ssafyAccounts.size());
        }

        for (SsafyApiClient.DemandDepositAccountItem item : ssafyAccounts) {
            if (accountRepository.existsByAccountNoAndStatus(item.accountNo(), "ACTIVE")) {
                continue;
            }

            Account account = Account.create(
                    user,
                    item.accountNo(),
                    item.bankCode(),
                    item.bankName(),
                    item.accountName(),
                    item.accountBalance(),
                    1000000L, // dailyTransferLimit
                    1000000L, // oneTimeTransferLimit
                    item.accountExpiryDate(),
                    AccountType.PERSONAL
            );

            accountRepository.save(account);
        }
    }

    private Account getOwnedAccount(Long userId, Long accountId) {
        Account account = accountRepository.findByAccountIdAndStatusWithUser(accountId, "ACTIVE")
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
        if (!account.getUser().getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.ACCOUNT_NOT_OWNED);
        }
        return account;
    }

    private BusinessException mapSsafyException(SsafyApiException exception) {
        if ("TIMEOUT".equalsIgnoreCase(exception.getCode())) {
            return new BusinessException(ErrorCode.SSAFY_TIMEOUT, exception.getMessage());
        }
        return new BusinessException(ErrorCode.SSAFY_API_ERROR, exception.getMessage());
    }

    private Optional<Meeting> findMerchantTransferMeeting(
            Account ownedAccount,
            TransferRequest request,
            SsafyApiClient.TransferResult result
    ) {
        if (!isSupportedMerchantTransfer(request) || result == null) {
            return Optional.empty();
        }

        return meetingRepository.findByMeetingAccountAccountIdAndStatus(ownedAccount.getAccountId(), "ACTIVE");
    }

    private void publishMerchantTransferTimelineEvent(
            Account ownedAccount,
            Long userId,
            TransferRequest request,
            SsafyApiClient.TransferResult result,
            Optional<Meeting> merchantTransferMeeting
    ) {
        if (!isSupportedMerchantTransfer(request) || result == null) {
            return;
        }

        merchantTransferMeeting
                .ifPresentOrElse(meeting -> {
                    log.info(
                            "상점 결제 타임라인 초안 생성을 요청합니다. meetingId={}, accountId={}, transactionUniqueNo={}, merchantName={}",
                            meeting.getMeetingId(),
                            meeting.getMeetingAccount() != null ? meeting.getMeetingAccount().getAccountId() : null,
                            result.transactionUniqueNo(),
                            request.merchantName()
                    );
                    applicationEventPublisher.publishEvent(new MerchantTransferCompletedEvent(
                            meeting.getMeetingId(),
                            userId,
                            result.transactionUniqueNo(),
                            request.transactionBalance(),
                            request.merchantName(),
                            request.depositAccountNo()
                    ));
                }, () -> log.warn(
                        "상점 결제 타임라인 초안을 생성하지 못했습니다. 모임 공용 계좌 연결을 찾지 못했습니다. accountId={}, accountNo={}, depositAccountNo={}",
                        ownedAccount.getAccountId(),
                        ownedAccount.getAccountNo(),
                        request.depositAccountNo()
                ));
    }

    private void sendTransferCompletionNotification(
            Long userId,
            TransferRequest request,
            Optional<Meeting> merchantTransferMeeting
    ) {
        if (isSupportedMerchantTransfer(request)) {
            String targetUrl = merchantTransferMeeting
                    .map(meeting -> "/groups/" + meeting.getMeetingId() + "/expenses")
                    .orElse("/groups/none/expenses");
            String merchantName = MerchantTransferPresetResolver.resolveTitle(
                    request.depositAccountNo(),
                    request.merchantName()
            );

            notificationService.send(
                    userId,
                    "MERCHANT_PAYMENT",
                    "결제 완료",
                    merchantName + " 결제가 완료되었습니다.",
                    targetUrl
            );
            return;
        }

        notificationService.send(
                userId,
                "REMITTANCE",
                "송금 완료",
                request.depositAccountNo() + " 계좌로 송금이 완료되었습니다.",
                "/account/transfer"
        );
    }

    private boolean isSupportedMerchantTransfer(TransferRequest request) {
        if (request == null) {
            return false;
        }
        if (request.merchantName() == null || request.merchantName().isBlank()) {
            return false;
        }
        if (request.categoryName() == null || request.categoryName().isBlank()) {
            return false;
        }
        if (request.transactionSummary() == null || request.transactionSummary().isBlank()) {
            return false;
        }

        return SUPPORTED_MERCHANT_BANK_CODE.equals(request.depositBankCode())
                && SUPPORTED_MERCHANT_TRANSFER_ACCOUNT_NOS.contains(request.depositAccountNo());
    }

    private String safeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return "{}";
        }
    }

    private Map<String, String> getTimelineStatusByTransactionUniqueNo(Long meetingId, List<AccountTransaction> transactions) {
        List<String> transactionUniqueNos = transactions.stream()
                .map(AccountTransaction::getTransactionUniqueNo)
                .filter(transactionUniqueNo -> transactionUniqueNo != null && !transactionUniqueNo.isBlank())
                .distinct()
                .toList();

        if (transactionUniqueNos.isEmpty()) {
            return Map.of();
        }

        return timelinePostRepository.findAllByMeetingMeetingIdAndTransactionUniqueNoIn(meetingId, transactionUniqueNos)
                .stream()
                .collect(Collectors.toMap(
                        TimelinePost::getTransactionUniqueNo,
                        timelinePost -> timelinePost.getStatus().name(),
                        (currentStatus, nextStatus) -> currentStatus
                ));
    }

}
