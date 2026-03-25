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
                    // 이체 결과에 포함된 잔액(transactionAfterBalance)을 즉시 활용하여 성능 최적화
                    Long afterBalance = result.transactionAfterBalance();
                    account.updateBalance(afterBalance);
                    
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
                            afterBalance,
                            result.transactionSummary(),
                            "회비",
                            memberFee.getFeeEvent().getMeeting().getTitle()
                    ));
                });

        // 3. 입금 계좌 처리 (모임 계좌)
        accountRepository.findByAccountNoAndStatus(depositAccountNo, "ACTIVE")
                .ifPresent(account -> {
                    try {
                        // 입금 계좌는 정보 부족으로 잔액 조회가 불가피할 수 있으나, 실패 시에도 거래내역은 남김
                        Long depositBalance = ssafyApiClient.fetchBalance(ownerUserKey, depositAccountNo);
                        account.updateBalance(depositBalance);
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
                        // 잔액 조회 실패 시 기존 잔액 + 입금액으로 추측하여 저장 (사용자 경험 개선)
                        Long estimatedBalance = account.getAccountBalance() + result.transactionBalance();
                        account.updateBalance(estimatedBalance);
                        accountTransactionRepository.save(AccountTransaction.create(
                                account,
                                result.transactionUniqueNo(),
                                result.transactionDate(),
                                result.transactionTime(),
                                "1",
                                "입금",
                                withdrawalAccountNo,
                                result.transactionBalance(),
                                estimatedBalance,
                                result.transactionSummary(),
                                "회비",
                                memberFee.getMeetingMember().getUser().getName()
                        ));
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
