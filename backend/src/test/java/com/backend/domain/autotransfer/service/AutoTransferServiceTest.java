package com.backend.domain.autotransfer.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.service.AccountService;
import com.backend.domain.autotransfer.entity.AutoTransfer;
import com.backend.domain.autotransfer.repository.AutoTransferRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.fixture.DomainFixtures;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AutoTransferServiceTest {

    @Mock
    private AutoTransferRepository autoTransferRepository;

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private MeetingService meetingService;

    @Mock
    private AccountService accountService;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private AutoTransferService autoTransferService;

    @Test
    void 모임기반_자동이체를_생성하면_모임계좌를_목적지로_사용한다() {
        // 준비: 출금 계좌와 모임 공용 계좌를 각각 준비한다.
        com.backend.domain.user.entity.User user = DomainFixtures.user(1L);
        Account withdrawalAccount = DomainFixtures.verifiedAccount(10L, user);
        Account meetingAccount = DomainFixtures.verifiedAccount(20L, user);
        Meeting meeting = DomainFixtures.meeting(100L, meetingAccount);
        com.backend.domain.autotransfer.dto.request.CreateRequest request = new com.backend.domain.autotransfer.dto.request.CreateRequest(100L, null, null, 50_000L, 20);

        when(accountRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(1L, "ACTIVE")).thenReturn(List.of(withdrawalAccount));
        when(meetingService.ensureActiveMember(1L, 100L)).thenReturn(meeting);
        when(autoTransferRepository.existsByUserUserIdAndDepositAccountNoAndStatus(1L, meetingAccount.getAccountNo(), "ACTIVE")).thenReturn(false);
        when(autoTransferRepository.save(any(AutoTransfer.class))).thenAnswer(invocation -> {
            AutoTransfer autoTransfer = invocation.getArgument(0);
            ReflectionTestUtils.setField(autoTransfer, "autoTransferId", 300L);
            return autoTransfer;
        });

        // 실행: 자동이체를 생성한다.
        com.backend.domain.autotransfer.dto.response.CreateResponse response = autoTransferService.create(1L, request);

        // 검증: 모임 계좌번호가 목적지로 저장되어야 한다.
        assertThat(response.autoTransferId()).isEqualTo(300L);
        ArgumentCaptor<AutoTransfer> captor = ArgumentCaptor.forClass(AutoTransfer.class);
        verify(autoTransferRepository).save(captor.capture());
        assertThat(captor.getValue().getDepositAccountNo()).isEqualTo(meetingAccount.getAccountNo());
    }

    @Test
    void 동일한_목적지로_중복된_자동이체는_생성할수없다() {
        // 준비: 같은 목적지 계좌에 ACTIVE 자동이체가 이미 있다고 가정한다.
        com.backend.domain.user.entity.User user = DomainFixtures.user(1L);
        Account withdrawalAccount = DomainFixtures.verifiedAccount(10L, user);
        com.backend.domain.autotransfer.dto.request.CreateRequest request = new com.backend.domain.autotransfer.dto.request.CreateRequest(null, "004", "999900001111", 50_000L, 20);

        when(accountRepository.findAllByUserUserIdAndStatusOrderByCreatedAtDesc(1L, "ACTIVE")).thenReturn(List.of(withdrawalAccount));
        when(autoTransferRepository.existsByUserUserIdAndDepositAccountNoAndStatus(1L, "999900001111", "ACTIVE")).thenReturn(true);

        // 실행 + 검증: 중복 자동이체 예외가 발생해야 한다.
        assertThatThrownBy(() -> autoTransferService.create(1L, request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.DUPLICATE_AUTO_TRANSFER);
    }

    @Test
    void 스케줄러가_자동이체에_성공하면_성공알림을_남긴다() {
        // 준비: 오늘 실행 대상 자동이체와 출금 계좌를 준비한다.
        com.backend.domain.user.entity.User user = DomainFixtures.user(1L);
        Account withdrawalAccount = DomainFixtures.verifiedAccount(10L, user);
        AutoTransfer autoTransfer = DomainFixtures.autoTransfer(300L, user, null);
        ReflectionTestUtils.setField(autoTransfer, "transferDay", LocalDate.now().getDayOfMonth());

        when(autoTransferRepository.findAllByStatusAndTransferDay("ACTIVE", LocalDate.now().getDayOfMonth())).thenReturn(List.of(autoTransfer));
        when(accountRepository.findByAccountNoAndStatus(autoTransfer.getWithdrawalAccountNo(), "ACTIVE")).thenReturn(Optional.of(withdrawalAccount));
        doNothing().when(accountService).transfer(eq(1L), eq(10L), any(com.backend.domain.account.dto.request.TransferRequest.class));

        // 실행: 자동이체 스케줄러 로직을 수행한다.
        autoTransferService.executeScheduledTransfers();

        // 검증: 성공 알림이 발송되어야 한다.
        verify(notificationService).send(1L, "AUTO_TRANSFER_SUCCESS", "자동이체 성공", "50000원 자동이체가 완료되었습니다.", "/mypage/auto-transfer");
    }

    @Test
    void 스케줄러_실패시_실패알림을_남긴다() {
        // 준비: 자동이체 수행 중 계좌 이체가 실패하도록 구성한다.
        com.backend.domain.user.entity.User user = DomainFixtures.user(1L);
        Account withdrawalAccount = DomainFixtures.verifiedAccount(10L, user);
        AutoTransfer autoTransfer = DomainFixtures.autoTransfer(300L, user, null);
        ReflectionTestUtils.setField(autoTransfer, "transferDay", LocalDate.now().getDayOfMonth());

        when(autoTransferRepository.findAllByStatusAndTransferDay("ACTIVE", LocalDate.now().getDayOfMonth())).thenReturn(List.of(autoTransfer));
        when(accountRepository.findByAccountNoAndStatus(autoTransfer.getWithdrawalAccountNo(), "ACTIVE")).thenReturn(Optional.of(withdrawalAccount));
        doThrow(new RuntimeException("이체 실패")).when(accountService).transfer(eq(1L), eq(10L), any(com.backend.domain.account.dto.request.TransferRequest.class));

        // 실행: 자동이체 스케줄러 로직을 수행한다.
        autoTransferService.executeScheduledTransfers();

        // 검증: 실패 알림이 발송되어야 한다.
        verify(notificationService).send(1L, "AUTO_TRANSFER_FAIL", "자동이체 실패", "잔액 부족 또는 외부 오류로 자동이체가 실패했습니다.", "/mypage/auto-transfer");
    }
}
