package com.backend.domain.user.service;

import com.backend.domain.auth.service.SocialUserInfo;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.repository.UserRepository;
import com.backend.support.fixture.DomainFixtures;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserCommandServiceTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private UserCommandService userCommandService;

    @Test
    void 신규_소셜_사용자는_ID가_할당된_상태로_저장한다() {
        SocialUserInfo socialUserInfo = new SocialUserInfo(
                "google",
                "provider-123",
                "new-user@test.com",
                "새 사용자",
                "https://example.com/profile.png"
        );
        User savedUser = DomainFixtures.user(1L);

        when(userRepository.findByProviderAndProviderId("google", "provider-123")).thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(User.class))).thenReturn(savedUser);

        User result = userCommandService.upsertSocialUser(socialUserInfo, "user-key-1");

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(userCaptor.capture());

        assertThat(userCaptor.getValue().getUserId()).isNull();
        assertThat(userCaptor.getValue().getEmail()).isEqualTo("new-user@test.com");
        assertThat(userCaptor.getValue().getProvider()).isEqualTo("google");
        assertThat(result.getUserId()).isEqualTo(1L);
    }
}
