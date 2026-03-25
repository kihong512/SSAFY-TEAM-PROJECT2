package com.backend.domain.auth.service;

import com.backend.domain.auth.dto.AuthMeResponse;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.domain.user.entity.MfaEnrollmentStatus;
import com.backend.domain.user.entity.User;
import com.backend.domain.user.service.UserCommandService;
import com.backend.domain.user.service.UserQueryService;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthFacadeService {

    private final UserQueryService userQueryService;
    private final UserCommandService userCommandService;
    private final AuthSessionService authSessionService;
    private final MfaService mfaService;
    private final MeetingService meetingService;

    @Transactional(readOnly = true)
    public AuthMeResponse getCurrentUser(Long userId) {
        User user = userQueryService.getByIdOrThrow(userId);
        boolean mfaEnabled = mfaService.isMfaEnabled(userId);
        MfaEnrollmentStatus enrollmentStatus = mfaService.getEnrollmentStatus(userId);

        return new AuthMeResponse(
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getProvider(),
                user.getProfileImg(),
                mfaEnabled,
                !mfaEnabled && enrollmentStatus == MfaEnrollmentStatus.PENDING,
                enrollmentStatus
        );
    }

    public AuthSessionService.TokenBundle refreshSession(String refreshToken) {
        if (!StringUtils.hasText(refreshToken)) {
            log.debug("리프레시 토큰 쿠키가 없어 세션을 갱신하지 않습니다.");
            throw new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN);
        }
        return authSessionService.refreshSession(refreshToken);
    }

    public CompletedMfaLogin verifyMfaChallenge(String challengeId, String method, String code, boolean rememberDevice) {
        MfaService.VerifiedMfaLogin verifiedLogin = mfaService.verifyChallenge(challengeId, method, code, rememberDevice);
        AuthSessionService.TokenBundle tokenBundle = authSessionService.issueSession(verifiedLogin.user());
        return new CompletedMfaLogin(tokenBundle, verifiedLogin.trustedDeviceToken());
    }

    public void logout(String refreshToken, String challengeId) {
        if (StringUtils.hasText(refreshToken)) {
            authSessionService.revokeSession(refreshToken);
        }
        if (StringUtils.hasText(challengeId)) {
            mfaService.deleteChallenge(challengeId);
        }
    }

    @Transactional
    public void withdraw(Long userId, String refreshToken, String challengeId) {
        meetingService.handleUserWithdraw(userId);
        userCommandService.withdrawUser(userId);
        logout(refreshToken, challengeId);
    }

    public record CompletedMfaLogin(
            AuthSessionService.TokenBundle tokenBundle,
            String trustedDeviceToken
    ) {
    }
}
