package com.backend.domain.user.service;

import com.backend.domain.auth.service.SocialUserInfo;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.event.UserRegisteredEvent;
import com.backend.domain.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserCommandServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private UserCommandService userCommandService;

    @Test
    void 유저를_생성하면_회원가입_이벤트가_발행된다() {
        // given
        SocialUserInfo userInfo = new SocialUserInfo("test@example.com", "테스터", "profile.jpg", "kakao", "12345");
        String userKey = "user-key";
        User user = User.create(userKey, userInfo.email(), userInfo.name(), userInfo.profileImg(), userInfo.provider(), userInfo.providerId());
        
        when(userRepository.save(any(User.class))).thenReturn(user);

        // when
        userCommandService.upsertSocialUser(userInfo, userKey);

        // then
        verify(userRepository).save(any(User.class));
        verify(eventPublisher).publishEvent(any(UserRegisteredEvent.class));
    }
}
