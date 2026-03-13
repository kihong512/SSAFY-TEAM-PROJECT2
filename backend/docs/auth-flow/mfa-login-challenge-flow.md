# MFA 로그인 챌린지 흐름

## 목적

이미 MFA가 활성화된 사용자가 다시 로그인할 때,
OTP 또는 백업 코드로 2차 인증을 완료하고 최종 세션을 발급받는 흐름을 설명합니다.

## 언제 진입하는가

- 소셜 로그인은 성공했지만 `MfaService.requiresChallenge()`가 `true`일 때
- 즉, `user_mfa`가 `ENABLED`이고 신뢰 기기 쿠키가 없거나 만료되었을 때

## 관련 화면과 엔드포인트

- 프런트 화면
  `/auth/callback`
  `/mfa/verify`
- 백엔드 API
  `GET /api/v1/auth/mfa/challenge`
  `POST /api/v1/auth/mfa/verify`
  `POST /api/v1/auth/refresh`
  `POST /api/v1/auth/logout`
- 핵심 서비스
  `OAuth2LoginSuccessHandler`, `MfaService`, `AuthFacadeService`, `AuthSessionService`, `MfaVerifyPage`

## 단계별 흐름

1. 소셜 로그인은 성공했지만 `OAuth2LoginSuccessHandler`가 `MfaService.requiresChallenge()`를 호출했을 때 `true`가 반환됩니다.
2. 백엔드는 access/refresh를 발급하지 않고 `tt_mfa_challenge` 쿠키만 발급합니다.
3. 프런트는 `/auth/callback`에서 먼저 `GET /api/v1/auth/me`를 시도하지만 401을 받습니다.
4. 이어서 `GET /api/v1/auth/mfa/challenge`를 호출하면 `challengeActive=true`와 provider, expiresAt을 받습니다.
5. `AuthContext` 상태가 `mfa_pending`으로 바뀌고 `/mfa/verify`로 이동합니다.
6. 사용자는 OTP 방식 또는 백업 코드 방식을 선택합니다.
7. `rememberDevice=true`를 함께 보낼 수도 있습니다.
8. 프런트는 `POST /api/v1/auth/mfa/verify`에 `{ method, code, rememberDevice }`를 전송합니다.
9. `MfaService.verifyChallenge()`는 Redis의 `auth:mfa:challenge:{challengeId}`를 읽고, method에 따라 OTP 검증 또는 백업 코드 소모를 수행합니다.
10. 검증이 성공하면 challenge를 삭제하고, `rememberDevice=true`면 `user_mfa_trusted_device`에 해시 토큰을 저장합니다.
11. `AuthFacadeService.verifyMfaChallenge()`는 `AuthSessionService.issueSession()`을 호출해 access/refresh JWT를 발급합니다.
12. 백엔드는 `tt_access_token`, `tt_refresh_token`을 발급하고 `tt_mfa_challenge`를 제거합니다.
13. 프런트가 인증 상태를 다시 읽으면 `authenticated`가 되고 `/groups`로 이동합니다.

## 흐름 다이어그램

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant BE as Backend
    participant MFA as MfaService
    participant REDIS as Redis
    participant DB as Database
    participant SES as AuthSessionService

    FE->>BE: 소셜 로그인 완료 후 /auth/callback 진입
    FE->>BE: GET /api/v1/auth/me
    BE-->>FE: 401 Unauthorized
    FE->>BE: GET /api/v1/auth/mfa/challenge
    BE->>REDIS: auth:mfa:challenge:{challengeId} 조회
    REDIS-->>BE: challenge record
    BE-->>FE: challengeActive=true
    FE->>BE: POST /api/v1/auth/mfa/verify
    BE->>MFA: verifyChallenge(challengeId, method, code, rememberDevice)
    MFA->>REDIS: challenge 삭제
    alt OTP 방식
        MFA->>DB: user_mfa.secret_enc 기반 OTP 검증
    else 백업 코드 방식
        MFA->>DB: user_mfa_backup_code 1회 사용 처리
    end
    opt 신뢰 기기 기억
        MFA->>DB: user_mfa_trusted_device 저장
    end
    BE->>SES: issueSession(user)
    SES->>REDIS: auth:refresh:{sessionId} 저장
    BE-->>FE: access/refresh 쿠키 발급 + challenge 쿠키 제거
```

## 성공 분기

- OTP 코드 검증 성공
  즉시 access/refresh 세션이 발급됩니다.
- 백업 코드 검증 성공
  해당 코드는 `used_at`이 기록되어 재사용할 수 없습니다.
- `rememberDevice=true`
  `tt_trusted_device` 쿠키가 내려가고, 다음 로그인에서 같은 기기면 챌린지를 건너뛸 수 있습니다.

## 실패 분기

- challenge 쿠키가 없거나 Redis record가 만료되면 `MFA_CHALLENGE_EXPIRED`가 발생합니다.
- OTP 코드 형식이 잘못되거나 값이 틀리면 `INVALID_OTP_CODE`가 발생합니다.
- 백업 코드가 일치하지 않거나 이미 사용된 경우 `INVALID_BACKUP_CODE`가 발생합니다.
- 잘못된 `method` 값은 입력 오류로 처리됩니다.
- 사용자가 취소하면 `POST /api/v1/auth/logout`으로 쿠키를 정리하고 로그인 화면으로 돌아갑니다.

## 상태 변화 요약

| 단계 | 쿠키 상태 | 프런트 상태 |
| --- | --- | --- |
| 챌린지 발급 직후 | `tt_mfa_challenge`만 존재 | `mfa_pending` |
| OTP/백업 코드 검증 성공 | `tt_access_token`, `tt_refresh_token` 발급 | `authenticated` |
| 신뢰 기기 등록 성공 | `tt_trusted_device` 추가 | 다음 로그인부터 챌린지 생략 가능 |

## Refresh 세션과의 연결

- MFA 검증이 끝난 뒤에만 `AuthSessionService.issueSession()`이 실행됩니다.
- Refresh 세션은 Redis `auth:refresh:{sessionId}`에 저장됩니다.
- 이후 `POST /api/v1/auth/refresh`는 현재 refresh id와 직전 refresh id를 비교해 세션 회전을 처리합니다.

상세 응답 필드는 [../api/user.md](../api/user.md)를 참고하세요.
