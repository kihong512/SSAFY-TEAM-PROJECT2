package com.backend.domain.auth.service;

import com.backend.domain.user.entity.User;
import com.backend.domain.user.repository.UserRepository;
import com.backend.domain.user.service.UserCommandService;
import com.backend.global.ssafy.SsafyMemberService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class SocialAuthService {

    private final UserRepository userRepository;
    private final UserCommandService userCommandService;
    private final SsafyMemberService ssafyMemberService;

    public User processOAuthLogin(String provider, Map<String, Object> attributes) {
        SocialUserInfo socialUserInfo = SocialUserInfo.from(provider, attributes);

        String userKey = userRepository.findByProviderAndProviderId(socialUserInfo.provider(), socialUserInfo.providerId())
                .filter(user -> StringUtils.hasText(user.getUserKey()))
                .map(User::getUserKey)
                .orElseGet(() -> ssafyMemberService.ensureUserKey(socialUserInfo.email()));

        return userCommandService.upsertSocialUser(socialUserInfo, userKey);
    }
}
