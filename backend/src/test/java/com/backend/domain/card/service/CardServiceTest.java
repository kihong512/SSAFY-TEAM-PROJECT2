package com.backend.domain.card.service;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.repository.AccountRepository;
import com.backend.domain.account.repository.AccountTransactionRepository;
import com.backend.domain.card.dto.CardDto;
import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.card.entity.CardProduct;
import com.backend.domain.card.entity.UserCard;
import com.backend.domain.card.repository.CardPaymentRepository;
import com.backend.domain.card.repository.CardProductRepository;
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
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CardServiceTest {

    @Mock
    private UserCardRepository userCardRepository;

    @Mock
    private CardPaymentRepository cardPaymentRepository;

    @Mock
    private CardProductRepository cardProductRepository;

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private AccountTransactionRepository accountTransactionRepository;

    @Mock
    private UserQueryService userQueryService;

    @Mock
    private MeetingService meetingService;

    @Mock
    private NotificationService notificationService;

    @Mock
    private SsafyApiClient ssafyApiClient;

    @Mock
    private ApplicationEventPublisher applicationEventPublisher;

    @Mock
    private com.backend.global.ssafy.repository.FailedTransactionRepository failedTransactionRepository;

    @Mock
    private com.backend.global.ssafy.repository.PendingTransactionRepository pendingTransactionRepository;

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private CardService cardService;

    @Test
    void 카드등록이_성공하면_카드와_알림을_저장한다() {
        // 준비: 신규 카드 등록에 필요한 사용자와 카드 상품 응답을 구성한다.
        User user = DomainFixtures.user(1L);
        CardProduct savedProduct = DomainFixtures.cardProduct(1L);
        CardDto.RegisterRequest request = new CardDto.RegisterRequest("1234123412341234", "123", "1111222233334444", "법카");
        SsafyApiClient.CardRegistrationResult result = new SsafyApiClient.CardRegistrationResult("1234123412341234", "체크카드", "SSAFY 카드", "20991231");

        when(userCardRepository.existsByCardNoAndStatus(request.cardNo(), "ACTIVE")).thenReturn(false);
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(ssafyApiClient.registerCard(user.getUserKey(), request.cardNo(), request.cvc(), request.withdrawalAccountNo())).thenReturn(result);
        when(cardProductRepository.findAll()).thenReturn(List.of(savedProduct));

        // 실행: 카드 등록을 수행한다.
        cardService.registerCard(1L, request);

        // 검증: 사용자 카드 저장과 카드 발급 알림이 호출되어야 한다.
        verify(userCardRepository).save(any(UserCard.class));
        verify(notificationService).send(1L, "CARD_ISSUED", "카드 발급 완료", "신청하신 카드가 발급되었습니다.", "/mypage/cards");
    }

    @Test
    void 카드결제가_성공하면_결제내역과_계좌미러거래를_저장하고_이벤트를_발행한다() {
        // 준비: 모임 결제로 사용할 카드, 계좌, 모임과 SSAFY 승인 결과를 준비한다.
        User user = DomainFixtures.user(1L);
        Account meetingAccount = DomainFixtures.verifiedAccount(10L, user);
        Meeting meeting = DomainFixtures.meeting(100L, meetingAccount);
        CardProduct cardProduct = DomainFixtures.cardProduct(1L);
        UserCard userCard = DomainFixtures.userCard(20L, user, cardProduct, meetingAccount.getAccountNo());
        CardDto.PaymentRequest request = new CardDto.PaymentRequest(12_000L, "테스트 상점", 100L);
        SsafyApiClient.CardPaymentResult result = new SsafyApiClient.CardPaymentResult("PAY-1", "20260316", "120000", 12_000L, "MERCHANT-1", "테스트 상점", "CATEGORY-1", "카페");

        when(userCardRepository.findByCardNoAndUserUserIdAndStatus(userCard.getCardNo(), 1L, "ACTIVE")).thenReturn(Optional.of(userCard));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(meetingService.ensureActiveMember(1L, 100L)).thenReturn(meeting);
        when(ssafyApiClient.payCard(user.getUserKey(), userCard.getCardNo(), 12_000L, "테스트 상점")).thenReturn(result);
        when(cardPaymentRepository.findByTransactionUniqueNo("PAY-1")).thenReturn(Optional.empty());
        when(cardPaymentRepository.save(any(CardPayment.class))).thenAnswer(invocation -> {
            CardPayment payment = invocation.getArgument(0);
            ReflectionTestUtils.setField(payment, "cardPaymentId", 300L);
            return payment;
        });

        // 실행: 카드 결제를 수행한다.
        CardDto.PaymentResponse response = cardService.pay(1L, userCard.getCardNo(), request);

        // 검증: 결제 응답과 계좌 미러 거래, 이벤트 발행이 모두 수행되어야 한다.
        assertThat(response.paymentUniqueNo()).isEqualTo("PAY-1");
        verify(accountTransactionRepository).save(any());
        verify(applicationEventPublisher).publishEvent(any(CardPaymentCompletedEvent.class));
        assertThat(meetingAccount.getAccountBalance()).isEqualTo(288_000L);
    }

    @Test
    void 카드결제_로컬저장에_실패하면_failed_transaction을_남긴다() {
        // 준비: SSAFY 승인 이후 카드 결제 저장이 실패하도록 구성한다.
        User user = DomainFixtures.user(1L);
        Account meetingAccount = DomainFixtures.verifiedAccount(10L, user);
        Meeting meeting = DomainFixtures.meeting(100L, meetingAccount);
        CardProduct cardProduct = DomainFixtures.cardProduct(1L);
        UserCard userCard = DomainFixtures.userCard(20L, user, cardProduct, meetingAccount.getAccountNo());
        CardDto.PaymentRequest request = new CardDto.PaymentRequest(12_000L, "테스트 상점", 100L);
        SsafyApiClient.CardPaymentResult result = new SsafyApiClient.CardPaymentResult("PAY-1", "20260316", "120000", 12_000L, "MERCHANT-1", "테스트 상점", "CATEGORY-1", "카페");

        when(userCardRepository.findByCardNoAndUserUserIdAndStatus(userCard.getCardNo(), 1L, "ACTIVE")).thenReturn(Optional.of(userCard));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);
        when(meetingService.ensureActiveMember(1L, 100L)).thenReturn(meeting);
        when(ssafyApiClient.payCard(user.getUserKey(), userCard.getCardNo(), 12_000L, "테스트 상점")).thenReturn(result);
        when(cardPaymentRepository.findByTransactionUniqueNo("PAY-1")).thenReturn(Optional.empty());
        when(cardPaymentRepository.save(any(CardPayment.class))).thenThrow(new RuntimeException("로컬 저장 실패"));

        // 실행 + 검증: failed_transaction 저장 후 LOCAL_SAVE_FAILED 예외가 발생해야 한다.
        assertThatThrownBy(() -> cardService.pay(1L, userCard.getCardNo(), request))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.LOCAL_SAVE_FAILED);

        verify(failedTransactionRepository).save(any());
    }

    @Test
    void 카드결제를_취소하면_환급미러거래를_남기고_상태를_변경한다() {
        // 준비: 이미 승인된 카드 결제와 연결 계좌를 만든다.
        User user = DomainFixtures.user(1L);
        Account account = DomainFixtures.verifiedAccount(10L, user);
        CardProduct cardProduct = DomainFixtures.cardProduct(1L);
        UserCard userCard = DomainFixtures.userCard(20L, user, cardProduct, account.getAccountNo());
        CardPayment payment = DomainFixtures.cardPayment(300L, userCard, account, null, "PAY-1");

        when(cardPaymentRepository.findByTransactionUniqueNo("PAY-1")).thenReturn(Optional.of(payment));
        doNothing().when(ssafyApiClient).cancelCardPayment(user.getUserKey(), "PAY-1");

        // 실행: 카드 결제 취소를 수행한다.
        cardService.cancelPayment(1L, "PAY-1");

        // 검증: 상태는 취소로 변경되고 환급 거래가 저장되어야 한다.
        assertThat(payment.getStatus()).isEqualTo("CANCELED");
        verify(accountTransactionRepository).save(any());
        assertThat(account.getAccountBalance()).isEqualTo(312_000L);
    }

    @Disabled("TODO: 카드 결제 타임아웃 후 pending_transaction 재조회 복구가 아직 구현되지 않음")
    @Test
    void 카드결제_타임아웃_pending_복구흐름은_추후_구현예정이다() {
        // 준비: 현재 구현은 카드 결제 타임아웃을 pending_transaction에 적재하지 않는다.

        // 실행: TODO 기준점 테스트이므로 실제 서비스 호출은 생략한다.

        // 검증: 향후 재조회 복구 로직이 추가되면 pending 해소와 로컬 미러링 여부를 검증한다.
    }
}
