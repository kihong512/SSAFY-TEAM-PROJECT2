package com.backend.domain.account.service;

import com.backend.domain.account.dto.request.TransferRequest;
import com.backend.domain.account.dto.request.VerifyConfirmRequest;
import com.backend.domain.account.dto.response.AccountItem;
import com.backend.domain.account.dto.response.CalendarItem;
import com.backend.domain.account.dto.response.TransactionItem;
import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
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
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accountRepository;
    private final AccountTransactionRepository accountTransactionRepository;
    private final AccountTransactionService accountTransactionService;
    private final UserQueryService userQueryService;
    private final MeetingService meetingService;
    private final NotificationService notificationService;
    private final SsafyApiClient ssafyApiClient;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<AccountItem> getMyAccounts(Long userId) {
        return accountRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE")
                .stream()
                .map(AccountItem::from)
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

    public void sendVerification(Long userId, Long accountId) {
        Account account = getOwnedAccount(userId, accountId);
        User user = userQueryService.getByIdOrThrow(userId);
        try {
            ssafyApiClient.sendAccountAuth(user.getUserKey(), account.getBankCode(), account.getAccountNo(), "SSAFY");
        } catch (SsafyApiException e) {
            throw mapSsafyException(e);
        }
    }

    public void confirmVerification(Long userId, Long accountId, VerifyConfirmRequest request) {
        Account account = getOwnedAccount(userId, accountId);
        User user = userQueryService.getByIdOrThrow(userId);
        try {
            ssafyApiClient.confirmAccountAuth(user.getUserKey(), account.getBankCode(), account.getAccountNo(), request.authCode(), request.authText());
            try {
                accountTransactionService.markAccountVerified(accountId);
            } catch (Exception e) {
                accountTransactionService.saveFailedTransaction(
                        "ACCOUNT_VERIFICATION",
                        "{}",
                        safeJson(new RecoveryPayloads.AccountVerificationRecoveryRequest(accountId)),
                        e.getMessage()
                );
                throw new BusinessException(ErrorCode.LOCAL_SAVE_FAILED, "계좌 인증 후 로컬 저장에 실패했습니다.");
            }
        } catch (SsafyApiException e) {
            throw mapSsafyException(e);
        }
    }

    public void transfer(Long userId, Long accountId, TransferRequest request) {
        Account account = getOwnedAccount(userId, accountId);
        if (!account.isVerified()) {
            throw new BusinessException(ErrorCode.ACCOUNT_NOT_VERIFIED);
        }
        User user = userQueryService.getByIdOrThrow(userId);
        SsafyApiClient.TransferResult result = null;
        try {
            result = ssafyApiClient.transfer(
                    user.getUserKey(),
                    request.withdrawalAccountNo(),
                    request.depositBankCode(),
                    request.depositAccountNo(),
                    request.transactionBalance(),
                    "송금"
            );
            accountTransactionService.saveTransferResult(accountId, request, result);
            notificationService.send(userId, "REMITTANCE", "송금 완료", request.depositAccountNo() + " 계좌로 송금이 완료되었습니다.", "/account/transfer");
        } catch (SsafyApiException e) {
            if ("TIMEOUT".equalsIgnoreCase(e.getCode())) {
                accountTransactionService.savePendingTransaction(
                        "TRANSFER",
                        safeJson(new RecoveryPayloads.TransferRecoveryRequest(accountId, request))
                );
            }
            throw mapSsafyException(e);
        } catch (Exception e) {
            accountTransactionService.saveFailedTransaction(
                    "TRANSFER",
                    safeJson(result),
                    safeJson(new RecoveryPayloads.TransferRecoveryRequest(accountId, request)),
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
        return accountTransactionRepository.findByAccountAndYearMonth(meetingAccount, year + month)
                .stream()
                .filter(transaction -> transactionType == null || transactionType.equals(transaction.getTransactionType()))
                .filter(transaction -> category == null || category.equals(transaction.getCategoryName()))
                .map(TransactionItem::from)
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

    private String safeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return "{}";
        }
    }

}
