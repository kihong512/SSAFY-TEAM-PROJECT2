package com.backend.domain.notification.service;

import com.backend.domain.notification.entity.Notification;
import com.backend.domain.notification.repository.NotificationRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.fixture.DomainFixtures;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private UserQueryService userQueryService;

    @InjectMocks
    private NotificationService notificationService;

    @Test
    void 알림을_보내면_targetUrl이_그대로_저장된다() {
        User user = DomainFixtures.user(1L);
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);

        notificationService.send(
                1L,
                "PHOTO_REQUEST",
                "사진 업로드 요청",
                "사진을 등록해 주세요.",
                "/meeting/100/payment/TX-1"
        );

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        assertThat(captor.getValue().getTargetUrl()).isEqualTo("/meeting/100/payment/TX-1");
    }

    @Test
    void 단건_읽음처리를_하면_isRead가_true가_된다() {
        Notification notification = DomainFixtures.notification(10L, DomainFixtures.user(1L));
        when(notificationRepository.findByNotificationIdAndUserUserId(10L, 1L)).thenReturn(Optional.of(notification));

        notificationService.markAsRead(1L, 10L);

        assertThat(notification.isRead()).isTrue();
    }

    @Test
    void 전체_읽음처리는_repository_벌크메서드를_호출한다() {
        notificationService.markAllAsRead(1L);

        verify(notificationRepository).markAllAsRead(1L);
    }

    @Test
    void 알림을_삭제하면_repository_delete를_호출한다() {
        Notification notification = DomainFixtures.notification(10L, DomainFixtures.user(1L));
        when(notificationRepository.findByNotificationIdAndUserUserId(10L, 1L)).thenReturn(Optional.of(notification));

        notificationService.delete(1L, 10L);

        verify(notificationRepository).delete(notification);
    }

    @Test
    void 존재하지_않는_알림을_삭제하면_예외가_발생한다() {
        when(notificationRepository.findByNotificationIdAndUserUserId(10L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> notificationService.delete(1L, 10L))
                .isInstanceOf(BusinessException.class)
                .satisfies((error) -> assertThat(((BusinessException) error).getErrorCode())
                        .isEqualTo(ErrorCode.NOTIFICATION_NOT_FOUND));
    }
}
