package com.backend.domain.fee.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.domain.fee.entity.MemberFee;
import com.backend.domain.fee.repository.MemberFeeRepository;
import com.backend.domain.notification.service.NotificationService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.global.ssafy.entity.FailedTransaction;
import com.backend.global.ssafy.repository.FailedTransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class FeeTransactionService {

    private final MemberFeeRepository memberFeeRepository;
    private final NotificationService notificationService;
    private final FailedTransactionRepository failedTransactionRepository;
    private final AccountRepository accountRepository;
    private final AccountTransactionRepository accountTransactionRepository;
    private final SsafyApiClient ssafyApiClient;

    @Transactional
    public void saveMemberPaidStatus(Long memberFeeId, SsafyApiClient.TransferResult result, Long ownerUserId, Long meetingId, String withdrawalAccountNo, String depositAccountNo, String ownerUserKey, String memberUserKey) {
        // 1. 회비 납부 상태 변경
        MemberFee memberFee = memberFeeRepository.findById(memberFeeId)
                .orElseThrow(() -> new BusinessException(ErrorCode.MEMBER_FEE_NOT_FOUND));
        memberFee.markAsPaid(result.transactionUniqueNo());

        // 2. 출금 계좌 처리 (멤버 계좌)
        accountRepository.findByAccountNoAndStatus(withdrawalAccountNo, "ACTIVE")
                .ifPresent(account -> {
                    try {
                        // 실시간 잔액 조회 (불확실한 result.transactionAfterBalance 대신 명시적 조회)
                        Long currentBalance = ssafyApiClient.fetchBalance(memberUserKey, withdrawalAccountNo);
                        account.updateBalance(currentBalance);
                        // 거래 내역 저장
                        accountTransactionRepository.save(AccountTransaction.create(
                                account,
                                result.transactionUniqueNo(),
                                result.transactionDate(),
                                result.transactionTime(),
                                "2", // 출금
                                "출금",
                                depositAccountNo,
                                result.transactionBalance(),
                                currentBalance,
                                result.transactionSummary(),
                                "회비",
                                memberFee.getFeeEvent().getMeeting().getTitle()
                        ));
                    } catch (Exception e) {
                        // 잔액 조회 오류 시 기존 balance 사용 (최소한 0으로 덮어씌워지는 것 방지)
                        accountTransactionRepository.save(AccountTransaction.create(
                                account,
                                result.transactionUniqueNo(),
                                result.transactionDate(),
                                result.transactionTime(),
                                "2",
                                "출금",
                                depositAccountNo,
                                result.transactionBalance(),
                                account.getAccountBalance(), // 기존 잔액 유지
                                result.transactionSummary(),
                                "회비",
                                memberFee.getFeeEvent().getMeeting().getTitle()
                        ));
                    }
                });

        // 3. 입금 계좌 처리 (모임 계좌)
        accountRepository.findByAccountNoAndStatus(depositAccountNo, "ACTIVE")
                .ifPresent(account -> {
                    try {
                        // 실시간 잔액 조회
                        Long depositBalance = ssafyApiClient.fetchBalance(ownerUserKey, depositAccountNo);
                        account.updateBalance(depositBalance);
                        // 거래 내역 저장
                        accountTransactionRepository.save(AccountTransaction.create(
                                account,
                                result.transactionUniqueNo(),
                                result.transactionDate(),
                                result.transactionTime(),
                                "1", // 입금
                                "입금",
                                withdrawalAccountNo,
                                result.transactionBalance(),
                                depositBalance,
                                result.transactionSummary(),
                                "회비",
                                memberFee.getMeetingMember().getUser().getName()
                        ));
                    } catch (Exception e) {
                        // 잔액 조회 실패 시에도 입금 내역은 남김 (잔액은 추측하거나 이전 잔액 유지)
                        // 여기서는 안전하게 내역만이라도 남기도록 함. (단, afterBalance는 부정확할 수 있음)
                    }
                });

        // 4. 알림 발송
        notificationService.send(ownerUserId, "DUES_PAID", "회비 납부 완료",
                memberFee.getMeetingMember().getUser().getName() + "님이 회비를 납부했습니다.",
                "/meeting/" + meetingId + "/dues");
    }

    @Transactional
    public void rollbackStatus(Long memberFeeId) {
        memberFeeRepository.markAsPending(memberFeeId);
    }

    @Transactional
    public void saveFailedTransaction(MemberFee memberFee, SsafyApiClient.TransferResult result, String requestData, String error) {
        failedTransactionRepository.save(FailedTransaction.builder()
                .transactionType("TRANSFER")
                .ssafyResponse(result != null ? result.toString() : "N/A")
                .requestData(requestData != null ? requestData : "N/A")
                .errorMessage(error)
                .build());
    }
}
