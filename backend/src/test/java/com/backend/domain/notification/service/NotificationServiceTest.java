package com.backend.domain.notification.service;

import com.backend.domain.notification.entity.Notification;
import com.backend.domain.notification.repository.NotificationRepository;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserQueryService;
import com.backend.support.fixture.DomainFixtures;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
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
    void 알림을_보내면_target_url이_그대로_저장된다() {
        // 준비: 알림 수신 사용자와 목적 URL을 구성한다.
        User user = DomainFixtures.user(1L);
        when(userQueryService.getByIdOrThrow(1L)).thenReturn(user);

        // 실행: 알림 저장 서비스를 호출한다.
        notificationService.send(1L, "PHOTO_REQUEST", "사진 업로드 요청", "사진을 등록해주세요.", "/meeting/100/payment/TX-1");

        // 검증: 저장되는 Notification 엔티티에 targetUrl이 들어 있어야 한다.
        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        assertThat(captor.getValue().getTargetUrl()).isEqualTo("/meeting/100/payment/TX-1");
    }

    @Test
    void 단건_읽음처리를_하면_is_read가_true가_된다() {
        // 준비: 읽지 않은 알림 한 건을 준비한다.
        Notification notification = DomainFixtures.notification(10L, DomainFixtures.user(1L));
        when(notificationRepository.findByNotificationIdAndUserUserId(10L, 1L)).thenReturn(Optional.of(notification));

        // 실행: 단건 읽음 처리를 수행한다.
        notificationService.markAsRead(1L, 10L);

        // 검증: 읽음 여부가 true여야 한다.
        assertThat(notification.isRead()).isTrue();
    }

    @Test
    void 전체_읽음처리는_repository_벌크메서드를_호출한다() {
        // 준비: 별도의 준비 데이터 없이 벌크 메서드 호출만 검증한다.

        // 실행: 전체 읽음 처리를 수행한다.
        notificationService.markAllAsRead(1L);

        // 검증: 사용자 기준 벌크 읽음 메서드가 호출되어야 한다.
        verify(notificationRepository).markAllAsRead(1L);
    }
}
