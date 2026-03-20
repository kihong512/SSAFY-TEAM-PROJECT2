package com.backend.domain.fee.service;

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

    @Transactional
    public void saveMemberPaidStatus(Long memberFeeId, String txId, Long ownerId, Long meetingId) {
        MemberFee memberFee = memberFeeRepository.findById(memberFeeId)
                .orElseThrow(() -> new BusinessException(ErrorCode.MEMBER_FEE_NOT_FOUND));
        memberFee.markAsPaid(txId);
        notificationService.send(ownerId, "DUES_PAID", "회비 납부 완료",
                memberFee.getMeetingMember().getUser().getName() + "님이 회비를 납부했습니다.",
                "/meeting/" + meetingId + "/dues");
    }

    @Transactional
    public void rollbackStatus(Long memberFeeId) {
        memberFeeRepository.markAsPending(memberFeeId);
    }

    @Transactional
    public void saveFailedTransaction(MemberFee memberFee, SsafyApiClient.TransferResult result, String error) {
        failedTransactionRepository.save(FailedTransaction.builder()
                .transactionType("TRANSFER")
                .ssafyResponse(result.toString())
                .errorMessage(error)
                .build());
    }
}
