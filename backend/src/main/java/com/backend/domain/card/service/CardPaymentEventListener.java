package com.backend.domain.card.service;

import com.backend.domain.card.entity.CardPayment;
import com.backend.domain.meeting.repository.MeetingMemberRepository;
import com.backend.domain.notification.service.NotificationService;
import com.backend.domain.timeline.service.TimelineService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.context.event.EventListener;

@Slf4j
@Component
@RequiredArgsConstructor
public class CardPaymentEventListener {

    private final CardService cardService;
    private final TimelineService timelineService;
    private final NotificationService notificationService;
    private final MeetingMemberRepository meetingMemberRepository;

    @Async("applicationTaskExecutor")
    @Transactional
    @EventListener
    public void handle(CardPaymentCompletedEvent event) {
        try {
            CardPayment payment = cardService.getPayment(event.paymentId());
            if (payment.getMeeting() == null) {
                return;
            }
            timelineService.createDraftFromCardPayment(payment);
            notificationService.send(
                    payment.getUserCard().getUser().getUserId(),
                    "PHOTO_REQUEST",
                    "영수증 사진 업로드 요청",
                    "결제 내역에 대한 사진을 업로드해주세요.",
                    "/meeting/" + payment.getMeeting().getMeetingId() + "/payment/" + payment.getTransactionUniqueNo()
            );
            notificationService.sendBulk(
                    meetingMemberRepository.findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(payment.getMeeting().getMeetingId(), "ACTIVE")
                            .stream()
                            .map(member -> member.getUser().getUserId())
                            .toList(),
                    "MOIM_PAID",
                    "모임 결제 완료",
                    payment.getMerchantName() + " 결제가 완료되었습니다.",
                    "/groups/" + payment.getMeeting().getMeetingId() + "/expenses"
            );
        } catch (Exception e) {
            log.error("카드 결제 후처리 중 오류가 발생했습니다. paymentId={}", event.paymentId(), e);
        }
    }
}
