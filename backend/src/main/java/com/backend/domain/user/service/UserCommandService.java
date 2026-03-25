package com.backend.domain.user.service;

import com.backend.domain.auth.service.SocialUserInfo;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.event.UserRegisteredEvent;
import com.backend.domain.user.repository.UserRepository;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserCommandService {

    private final UserRepository userRepository;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public User upsertSocialUser(SocialUserInfo socialUserInfo, String userKey) {
        return userRepository.findByProviderAndProviderId(socialUserInfo.provider(), socialUserInfo.providerId())
                .map(user -> updateExistingUser(user, socialUserInfo, userKey))
                .orElseGet(() -> createUser(socialUserInfo, userKey));
    }

    @Transactional
    public void withdrawUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        user.softDelete();
    }

    private User updateExistingUser(User user, SocialUserInfo socialUserInfo, String userKey) {
        if (user.isDeleted()) {
            user.restore();
        }
        user.updateOAuthProfile(socialUserInfo.email(), socialUserInfo.name(), socialUserInfo.profileImg());
        if (user.getUserKey() == null || user.getUserKey().isBlank()) {
            user.assignUserKey(userKey);
        }
        return user;
    }

    private User createUser(SocialUserInfo socialUserInfo, String userKey) {
        User user = User.create(
                userKey,
                socialUserInfo.email(),
                socialUserInfo.name(),
                socialUserInfo.profileImg(),
                socialUserInfo.provider(),
                socialUserInfo.providerId()
        );

        User savedUser = userRepository.saveAndFlush(user);
        if (savedUser.getUserId() == null) {
            throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "사용자 식별자 생성에 실패했습니다.");
        }
        eventPublisher.publishEvent(new UserRegisteredEvent(savedUser.getUserId(), savedUser.getUserKey()));

        return savedUser;
    }
}
