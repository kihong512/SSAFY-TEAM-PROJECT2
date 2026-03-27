package com.backend.domain.autotransfer.service;

import com.backend.domain.account.dto.request.TransferRequest;
import com.backend.domain.account.entity.Account;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.service.AccountService;
import com.backend.domain.autotransfer.dto.request.CreateRequest;
import com.backend.domain.autotransfer.dto.response.AutoTransferItem;
import com.backend.domain.autotransfer.dto.response.CreateResponse;
import com.backend.domain.autotransfer.entity.AutoTransfer;
import com.backend.domain.autotransfer.repository.AutoTransferRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AutoTransferService {

    private final AutoTransferRepository autoTransferRepository;
    private final AccountRepository accountRepository;
    private final MeetingService meetingService;
    private final AccountService accountService;
    private final NotificationService notificationService;

    public List<AutoTransferItem> getMyAutoTransfers(Long userId) {
        return autoTransferRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE")
                .stream()
                .map(autoTransfer -> AutoTransferItem.from(autoTransfer, autoTransfer.calculateNextTransferDate(LocalDate.now())))
                .toList();
    }

    @Transactional
    public CreateResponse create(Long userId, CreateRequest request) {
        Account withdrawalAccount = findDefaultWithdrawalAccount(userId);
        Meeting meeting = null;
        String depositBankCode = request.depositBankCode();
        String depositBankName = null;
        String depositAccountNo = request.depositAccountNo();
        if (request.meetingId() != null) {
            meeting = meetingService.ensureActiveMember(userId, request.meetingId());
            if (meeting.getMeetingAccount() == null) {
                throw new BusinessException(ErrorCode.MEETING_ACCOUNT_REQUIRED);
            }
            depositBankCode = meeting.getMeetingAccount().getBankCode();
            depositBankName = meeting.getMeetingAccount().getBankName();
            depositAccountNo = meeting.getMeetingAccount().getAccountNo();
        }
        if (depositAccountNo == null || depositAccountNo.isBlank()) {
            throw new BusinessException(ErrorCode.DEPOSIT_ACCOUNT_REQUIRED);
        }
        if (autoTransferRepository.existsByUserUserIdAndDepositAccountNoAndStatus(userId, depositAccountNo, "ACTIVE")) {
            throw new BusinessException(ErrorCode.DUPLICATE_AUTO_TRANSFER);
        }
        AutoTransfer autoTransfer = autoTransferRepository.save(AutoTransfer.create(
                withdrawalAccount.getUser(),
                meeting,
                request.transferDay(),
                request.amount(),
                depositBankCode,
                depositBankName != null ? depositBankName : "직접입력",
                depositAccountNo,
                withdrawalAccount.getAccountNo()
        ));
        return new CreateResponse(autoTransfer.getAutoTransferId());
    }

    @Transactional
    public void cancel(Long userId, Long autoTransferId) {
        AutoTransfer autoTransfer = autoTransferRepository.findByAutoTransferIdAndUserUserId(autoTransferId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUTO_TRANSFER_NOT_FOUND));
        autoTransfer.deactivate();
    }

    @Transactional
    public void executeScheduledTransfers() {
        int today = LocalDate.now().getDayOfMonth();
        for (AutoTransfer autoTransfer : autoTransferRepository.findAllByStatusAndTransferDay("ACTIVE", today)) {
            try {
                Account withdrawalAccount = accountRepository.findByAccountNoAndStatus(autoTransfer.getWithdrawalAccountNo(), "ACTIVE")
                        .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
                accountService.transfer(
                        withdrawalAccount.getUser().getUserId(),
                        withdrawalAccount.getAccountId(),
                        new TransferRequest(
                                autoTransfer.getDepositBankCode(),
                                autoTransfer.getDepositAccountNo(),
                                autoTransfer.getAmount(),
                                autoTransfer.getWithdrawalAccountNo(),
                                null,
                                null,
                                null
                        )
                );
                notificationService.send(
                        withdrawalAccount.getUser().getUserId(),
                        "AUTO_TRANSFER_SUCCESS",
                        "자동이체 성공",
                        autoTransfer.getAmount() + "원 자동이체가 완료되었습니다.",
                        "/mypage/auto-transfer"
                );
            } catch (Exception e) {
                notificationService.send(
                        autoTransfer.getUser().getUserId(),
                        "AUTO_TRANSFER_FAIL",
                        "자동이체 실패",
                        "잔액 부족 또는 외부 오류로 자동이체가 실패했습니다.",
                        "/mypage/auto-transfer"
                );
            }
        }
    }

    private Account findDefaultWithdrawalAccount(Long userId) {
        return accountRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE").stream()
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));
    }
}
