package com.backend.domain.auth.controller;

import com.backend.domain.auth.dto.AuthMeResponse;
import com.backend.domain.auth.dto.MfaChallengeResponse;
import com.backend.domain.auth.dto.MfaCodeRequest;
import com.backend.domain.auth.dto.MfaCodesResponse;
import com.backend.domain.auth.dto.MfaDecisionRequest;
import com.backend.domain.auth.dto.MfaEnableRequest;
import com.backend.domain.auth.dto.MfaSetupResponse;
import com.backend.domain.auth.dto.MfaStatusResponse;
import com.backend.domain.auth.dto.MfaVerifyRequest;
import com.backend.domain.auth.service.AuthFacadeService;
import com.backend.domain.auth.service.AuthSessionService;
import com.backend.domain.auth.service.MfaService;
import com.backend.global.auth.AuthCookieService;
import com.backend.global.auth.CookieNames;
import com.backend.global.auth.UserPrincipal;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.global.response.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletResponse;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthFacadeService authFacadeService;
    private final AuthCookieService authCookieService;
    private final MfaService mfaService;

    public AuthController(AuthFacadeService authFacadeService, AuthCookieService authCookieService, MfaService mfaService) {
        this.authFacadeService = authFacadeService;
        this.authCookieService = authCookieService;
        this.mfaService = mfaService;
    }

    @GetMapping("/me")
    public ApiResponse<AuthMeResponse> getCurrentUser(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success(authFacadeService.getCurrentUser(principal.userId()));
    }

    @GetMapping("/csrf")
    public ApiResponse<Void> csrf(CsrfToken csrfToken) {
        return ApiResponse.success(null);
    }

    @PostMapping("/refresh")
    public ApiResponse<Void> refresh(
            @CookieValue(value = CookieNames.REFRESH_TOKEN, required = false) String refreshToken,
            HttpServletResponse response
    ) {
        AuthSessionService.TokenBundle tokenBundle = authFacadeService.refreshSession(refreshToken);
        authCookieService.writeAccessToken(response, tokenBundle.accessToken());
        authCookieService.writeRefreshToken(response, tokenBundle.refreshToken());
        return ApiResponse.success(null);
    }

    @DeleteMapping("/withdraw")
    public ApiResponse<Void> withdraw(
            @AuthenticationPrincipal UserPrincipal principal,
            @CookieValue(value = CookieNames.REFRESH_TOKEN, required = false) String refreshToken,
            @CookieValue(value = CookieNames.MFA_CHALLENGE, required = false) String challengeId,
            HttpServletResponse response
    ) {
        authFacadeService.withdraw(principal.userId(), refreshToken, challengeId);
        authCookieService.clearSessionCookies(response);
        return ApiResponse.success(null);
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @CookieValue(value = CookieNames.REFRESH_TOKEN, required = false) String refreshToken,
            @CookieValue(value = CookieNames.MFA_CHALLENGE, required = false) String challengeId,
            HttpServletResponse response
    ) {
        authFacadeService.logout(refreshToken, challengeId);
        authCookieService.clearSessionCookies(response);
        return ApiResponse.success(null);
    }

    @GetMapping("/mfa/challenge")
    public ApiResponse<MfaChallengeResponse> getChallenge(
            @CookieValue(value = CookieNames.MFA_CHALLENGE, required = false) String challengeId,
            HttpServletResponse response
    ) {
        MfaChallengeResponse challengeResponse = mfaService.getChallenge(challengeId);
        if (!challengeResponse.challengeActive()) {
            authCookieService.clearMfaChallengeCookie(response);
        }
        return ApiResponse.success(challengeResponse);
    }

    @PostMapping("/mfa/verify")
    public ApiResponse<Void> verifyChallenge(
            @Valid @RequestBody MfaVerifyRequest request,
            @CookieValue(value = CookieNames.MFA_CHALLENGE, required = false) String challengeId,
            HttpServletResponse response
    ) {
        AuthFacadeService.CompletedMfaLogin completedMfaLogin = authFacadeService.verifyMfaChallenge(
                challengeId,
                request.method(),
                request.code(),
                request.rememberDevice()
        );
        authCookieService.writeAccessToken(response, completedMfaLogin.tokenBundle().accessToken());
        authCookieService.writeRefreshToken(response, completedMfaLogin.tokenBundle().refreshToken());
        authCookieService.clearMfaChallengeCookie(response);
        if (completedMfaLogin.trustedDeviceToken() != null) {
            authCookieService.writeTrustedDevice(response, completedMfaLogin.trustedDeviceToken());
        }
        return ApiResponse.success(null);
    }

    @GetMapping("/mfa/status")
    public ApiResponse<MfaStatusResponse> getMfaStatus(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success(mfaService.getStatus(principal.userId()));
    }

    @PostMapping("/mfa/setup")
    public ApiResponse<MfaSetupResponse> startMfaSetup(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success(mfaService.startSetup(principal.userId()));
    }

    @PostMapping("/mfa/enable")
    public ApiResponse<MfaCodesResponse> enableMfa(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MfaEnableRequest request
    ) {
        return ApiResponse.success(mfaService.enable(principal.userId(), request.code()));
    }

    @PostMapping("/mfa/backup-codes/regenerate")
    public ApiResponse<MfaCodesResponse> regenerateBackupCodes(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MfaCodeRequest request
    ) {
        return ApiResponse.success(mfaService.regenerateBackupCodes(principal.userId(), request.code()));
    }

    @PostMapping("/mfa/disable")
    public ApiResponse<Void> disableMfa(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MfaCodeRequest request
    ) {
        mfaService.disable(principal.userId(), request.code());
        return ApiResponse.success(null);
    }

    @PostMapping("/mfa/decision")
    public ApiResponse<Void> decideMfaEnrollment(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MfaDecisionRequest request
    ) {
        if (!"DEFER".equalsIgnoreCase(request.decision())) {
            throw new BusinessException(ErrorCode.INVALID_MFA_DECISION);
        }
        mfaService.deferEnrollment(principal.userId());
        return ApiResponse.success(null);
    }
}
