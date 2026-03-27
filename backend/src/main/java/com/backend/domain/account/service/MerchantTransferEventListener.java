package com.backend.domain.account.service;

import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.repository.MeetingRepository;
import com.backend.domain.timeline.service.TimelineService;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Slf4j
@Component
@RequiredArgsConstructor
public class MerchantTransferEventListener {

    private final MeetingRepository meetingRepository;
    private final UserQueryService userQueryService;
    private final TimelineService timelineService;

    @Async("applicationTaskExecutor")
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handle(MerchantTransferCompletedEvent event) {
        try {
            Meeting meeting = meetingRepository.findByMeetingIdAndStatusNot(event.meetingId(), "DELETED")
                    .orElse(null);
            if (meeting == null) {
                return;
            }

            User user = userQueryService.getByIdOrThrow(event.userId());
            timelineService.createDraftFromMerchantTransfer(
                    meeting,
                    user,
                    event.transactionUniqueNo(),
                    event.spentAmount(),
                    event.merchantName(),
                    event.depositAccountNo()
            );
        } catch (Exception exception) {
            log.error(
                    "상점 결제 타임라인 초안 생성 중 오류가 발생했습니다. meetingId={}, userId={}, transactionUniqueNo={}",
                    event.meetingId(),
                    event.userId(),
                    event.transactionUniqueNo(),
                    exception
            );
        }
    }
}
