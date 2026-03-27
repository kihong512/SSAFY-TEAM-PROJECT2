package com.backend.domain.account.service;

import com.backend.domain.meeting.entity.Meeting;
import com.backend.domain.meeting.repository.MeetingRepository;
import com.backend.domain.timeline.service.TimelineService;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MerchantTransferEventListenerTest {

    @Mock
    private MeetingRepository meetingRepository;

    @Mock
    private UserQueryService userQueryService;

    @Mock
    private TimelineService timelineService;

    @InjectMocks
    private MerchantTransferEventListener merchantTransferEventListener;

    @Test
    void 모임이_없으면_타임라인_초안을_생성하지_않는다() {
        MerchantTransferCompletedEvent event = new MerchantTransferCompletedEvent(77L, 1L, "TX-1", 15_000L, "CGV", "0019119232780315");
        when(meetingRepository.findByMeetingIdAndStatusNot(77L, "DELETED")).thenReturn(Optional.empty());

        merchantTransferEventListener.handle(event);

        verify(timelineService, never()).createDraftFromMerchantTransfer(
                org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyString()
        );
    }

    @Test
    void 모임과_사용자를_찾으면_타임라인_초안을_생성한다() {
        MerchantTransferCompletedEvent event = new MerchantTransferCompletedEvent(77L, 1L, "TX-1", 15_000L, "CGV", "0019119232780315");
        Meeting meeting = mock(Meeting.class);
        User user = mock(User.class);

        when(meetingRepository.findByMeetingIdAndStatusNot(77L, "DELETED")).thenReturn(Optional.of(meeting));
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);

        merchantTransferEventListener.handle(event);

        verify(timelineService).createDraftFromMerchantTransfer(meeting, user, "TX-1", 15_000L, "CGV", "0019119232780315");
    }
}
