package com.backend.domain.card.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.card.entity.CardProduct;
import com.backend.domain.card.entity.UserCard;
import com.backend.domain.card.repository.CardPaymentRepository;
import com.backend.domain.card.repository.UserCardRepository;
import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.notification.service.NotificationService;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.SsafyApiClient;
import com.backend.support.fixture.DomainFixtures;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CardServiceTest {

    @Mock
    private UserCardRepository userCardRepository;

    @Mock
    private CardPaymentRepository cardPaymentRepository;

    @Mock
    private CardTransactionService cardTransactionService;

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
    private CardService cardService;

    @Test
    void 카드등록이_성공하면_카드저장과_알림전송을_요청한다() {
        User user = DomainFixtures.user(1L);
        com.backend.domain.card.dto.request.RegisterRequest request =
                new com.backend.domain.card.dto.request.RegisterRequest("1234123412341234", "123", "1111222233334444", "TEST");
        SsafyApiClient.CardRegistrationResult result =
                new SsafyApiClient.CardRegistrationResult("1234123412341234", "TEST", "TEST", "20991231");

        when(userCardRepository.existsByCardNoAndStatus(request.cardNo(), "ACTIVE")).thenReturn(false);
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.registerCard(user.getUserKey(), request.cardNo(), request.cvc(), request.withdrawalAccountNo())).thenReturn(result);

        cardService.registerCard(1L, request);

        verify(cardTransactionService).saveRegisteredCard(user, result.cardNo(), request.cvc(), request.withdrawalAccountNo(), request.cardName(), result);
        verify(notificationService).send(eq(1L), eq("CARD_ISSUED"), anyString(), anyString(), eq("/mypage/cards"));
    }

    @Test
    void 카드결제가_성공하면_거래저장서비스에_위임하고_응답을_반환한다() {
        User user = DomainFixtures.user(1L);
        Account meetingAccount = DomainFixtures.verifiedAccount(10L, user);
        Meeting meeting = DomainFixtures.meeting(100L, meetingAccount);
        CardProduct cardProduct = DomainFixtures.cardProduct(1L);
        UserCard userCard = DomainFixtures.userCard(20L, user, cardProduct, meetingAccount.getAccountNo());
        CardPayment payment = DomainFixtures.cardPayment(300L, userCard, meetingAccount, meeting, "PAY-1");
        com.backend.domain.card.dto.request.PaymentRequest request =
                new com.backend.domain.card.dto.request.PaymentRequest(12_000L, "TEST", 100L);
        SsafyApiClient.CardPaymentResult result =
                new SsafyApiClient.CardPaymentResult("PAY-1", "20260316", "120000", 12_000L, "MERCHANT-1", "TEST", "CATEGORY-1", "TEST");

        when(userCardRepository.findByCardNoAndUserUserIdAndStatusWithUser(userCard.getCardNo(), 1L, "ACTIVE")).thenReturn(Optional.of(userCard));
        when(meetingService.ensureActiveMember(1L, 100L)).thenReturn(meeting);
        when(ssafyApiClient.payCard(user.getUserKey(), userCard.getCardNo(), 12_000L, request.merchantName())).thenReturn(result);
        when(cardTransactionService.persistApprovedPayment(userCard, meeting, result)).thenReturn(payment);

        com.backend.domain.card.dto.response.PaymentResponse response = cardService.pay(1L, userCard.getCardNo(), request);

        assertThat(response.paymentUniqueNo()).isEqualTo("PAY-1");
        verify(cardTransactionService).persistApprovedPayment(userCard, meeting, result);
    }

    @Test
    void 카드결제_로컬저장에_실패하면_failed_transaction을_남긴다() {
        User user = DomainFixtures.user(1L);
        Account meetingAccount = DomainFixtures.verifiedAccount(10L, user);
        Meeting meeting = DomainFixtures.meeting(100L, meetingAccount);
        CardProduct cardProduct = DomainFixtures.cardProduct(1L);
        UserCard userCard = DomainFixtures.userCard(20L, user, cardProduct, meetingAccount.getAccountNo());
        com.backend.domain.card.dto.request.PaymentRequest request =
                new com.backend.domain.card.dto.request.PaymentRequest(12_000L, "TEST", 100L);
        SsafyApiClient.CardPaymentResult result =
                new SsafyApiClient.CardPaymentResult("PAY-1", "20260316", "120000", 12_000L, "MERCHANT-1", "TEST", "CATEGORY-1", "TEST");

        when(userCardRepository.findByCardNoAndUserUserIdAndStatusWithUser(userCard.getCardNo(), 1L, "ACTIVE")).thenReturn(Optional.of(userCard));
        when(meetingService.ensureActiveMember(1L, 100L)).thenReturn(meeting);
        when(ssafyApiClient.payCard(user.getUserKey(), userCard.getCardNo(), 12_000L, request.merchantName())).thenReturn(result);
        when(cardTransactionService.persistApprovedPayment(userCard, meeting, result)).thenThrow(new RuntimeException("로컬 저장 실패"));

        assertThatThrownBy(() -> cardService.pay(1L, userCard.getCardNo(), request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.LOCAL_SAVE_FAILED);

        verify(cardTransactionService).saveFailedTransaction(eq("CARD_PAYMENT"), anyString(), anyString(), anyString());
    }

    @Test
    void 카드결제를_취소하면_취소저장서비스를_호출한다() {
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.verifiedAccount(10L, user);
        CardProduct cardProduct = DomainFixtures.cardProduct(1L);
        UserCard userCard = DomainFixtures.userCard(20L, user, cardProduct, account.getAccountNo());
        CardPayment payment = DomainFixtures.cardPayment(300L, userCard, account, null, "PAY-1");

        when(cardPaymentRepository.findByTransactionUniqueNoWithUser("PAY-1")).thenReturn(Optional.of(payment));
        doNothing().when(ssafyApiClient).cancelCardPayment(user.getUserKey(), "PAY-1");

        cardService.cancelPayment(1L, "PAY-1");

        verify(cardTransactionService).saveCancellation("PAY-1");
    }

    @Disabled("TODO: 카드 결제 타임아웃 이후 pending 복구 테스트는 추후 보강")
    @Test
    void 카드결제_타임아웃_pending_복구흐름은_추후_구현예정이다() {
    }
}
