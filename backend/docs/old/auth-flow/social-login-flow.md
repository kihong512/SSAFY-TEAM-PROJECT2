# 소셜 로그인 흐름

## 목적

Google 또는 Kakao 소셜 로그인을 시작한 뒤, 로컬 사용자 upsert와 `user_key` 확보를 거쳐
최종적으로 일반 로그인 완료 또는 MFA 로그인 챌린지로 분기되는 흐름을 설명합니다.

## 언제 진입하는가

- 프런트 로그인 화면에서 소셜 로그인 버튼을 누를 때
- `authApi.startSocialLogin(provider)`가 `/oauth2/authorization/{provider}`로 이동할 때

## 관련 화면과 엔드포인트

- 프런트 화면
  `LoginPage`, `AuthCallbackPage`
- 프런트 상태 처리
  `AuthContext.refreshAuthState()`, `AuthRoutes`
- 백엔드 진입점
  `GET /oauth2/authorization/{provider}`
  `GET /login/oauth2/code/{provider}`
  `GET /api/v1/auth/me`
  `GET /api/v1/auth/mfa/challenge`
- 핵심 서비스
  `OAuth2LoginSuccessHandler`, `SocialAuthService`, `SsafyMemberService`, `MfaService`, `AuthSessionService`

## 단계별 흐름

1. 프런트가 `GET /oauth2/authorization/google` 또는 `GET /oauth2/authorization/kakao`로 이동합니다.
2. Spring Security OAuth2가 소셜 제공자 인증을 완료하면 `OAuth2LoginSuccessHandler`가 실행됩니다.
3. `SocialAuthService.processOAuthLogin()`이 제공자 응답을 `SocialUserInfo`로 변환합니다.
4. `(provider, providerId)`로 기존 사용자를 찾고, `user_key`가 비어 있으면 `SsafyMemberService.ensureUserKey(email)`로 SSAFY 회원 키를 확보합니다.
5. `UserCommandService.upsertSocialUser()`가 `user` 테이블을 생성 또는 갱신합니다.
6. 백엔드는 기존 세션 쿠키를 정리한 뒤, `tt_trusted_device` 쿠키를 읽어 신뢰 기기 여부를 확인합니다.
7. `MfaService.requiresChallenge()`가 `true`면 `tt_mfa_challenge`만 발급하고, 아니면 `tt_access_token`과 `tt_refresh_token`을 발급합니다.
8. 백엔드는 항상 프런트를 `frontend.baseUrl + "/auth/callback"`으로 리다이렉트합니다.
9. `AuthCallbackPage`는 `refreshAuthState({ showLoading: false })`를 호출합니다.
10. `GET /api/v1/auth/me`가 성공하면 `mfaEnrollmentRequired` 값으로 `/groups` 또는 `/mfa/intro`로 분기합니다.
11. `GET /api/v1/auth/me`가 401이고 `GET /api/v1/auth/mfa/challenge`가 활성 상태면 `/mfa/verify`로 분기합니다.

## 흐름 다이어그램

```mermaid
sequenceDiagram
    participant U as User Browser
    participant FE as Frontend
    participant BE as Backend OAuth2
    participant SP as Social Provider
    participant SA as SocialAuthService
    participant SS as SsafyMemberService
    participant MFA as MfaService
    participant SES as AuthSessionService

    FE->>U: /oauth2/authorization/{provider} 이동
    U->>BE: OAuth2 로그인 시작
    BE->>SP: 인가/토큰 교환
    SP-->>BE: 사용자 정보 반환
    BE->>SA: processOAuthLogin(provider, attributes)
    SA->>SS: ensureUserKey(email)
    SS-->>SA: user_key 확보
    SA-->>BE: upsert된 User 반환
    BE->>MFA: requiresChallenge(user, trustedDeviceToken)
    alt MFA 챌린지 필요
        BE->>MFA: createChallenge(user)
        MFA-->>BE: challengeId
        BE-->>U: tt_mfa_challenge 쿠키 발급
    else 일반 로그인 완료
        BE->>SES: issueSession(user)
        SES-->>BE: accessToken, refreshToken
        BE-->>U: tt_access_token, tt_refresh_token 쿠키 발급
    end
    BE-->>FE: /auth/callback 리다이렉트
    FE->>BE: /api/v1/auth/me 또는 /api/v1/auth/mfa/challenge
```

## 성공 분기

- `MFA`가 비활성화되어 있고 `enrollment_status=PENDING`
  `/api/v1/auth/me` 응답의 `mfaEnrollmentRequired=true`
  `AuthCallbackPage`는 `/mfa/intro`로 이동합니다.
- `MFA`가 비활성화되어 있고 `enrollment_status=DEFERRED`
  `/groups`로 바로 이동합니다.
- `MFA`가 활성화되어 있고 신뢰 기기가 유효함
  바로 `tt_access_token`, `tt_refresh_token`을 받아 `/groups`로 이동합니다.
- `MFA`가 활성화되어 있고 신뢰 기기가 없음 또는 만료됨
  `tt_mfa_challenge`만 받아 `/mfa/verify`로 이동합니다.

## 실패 분기

- 제공자 응답에 이메일이 없으면 소셜 로그인 실패로 처리됩니다.
- SSAFY `user_key` 확보에 실패하면 `/login?error=social_auth`로 돌아갑니다.
- OAuth2 처리 중 예외가 발생하면 `OAuth2LoginSuccessHandler`가 `/login?error=social_auth`로 리다이렉트합니다.
- `/auth/callback`에서 `me`, `mfa/challenge` 모두 실패하면 프런트는 로그인 실패 화면으로 복귀합니다.

## 상태 변화 요약

| 시점 | 백엔드 상태 | 프런트 상태 |
| --- | --- | --- |
| OAuth2 성공 직후 | user upsert 완료 | 아직 미결정 |
| access/refresh 발급 후 | 로그인 완료 | `authenticated` 또는 `mfa_enroll_required` |
| challenge 발급 후 | 로그인 2차 인증 대기 | `mfa_pending` |

상세 응답 필드는 [../api/user.md](../api/user.md)를 참고하세요.
