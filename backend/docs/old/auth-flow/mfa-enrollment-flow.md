# 첫 로그인 MFA 등록 권유 흐름

## 목적

첫 로그인 직후 사용자가 MFA를 아직 켜지 않았을 때, 등록을 권유하고
"지금 등록" 또는 "나중에 하기"를 선택하는 흐름을 설명합니다.

## 언제 진입하는가

- 로그인은 완료되었지만 `GET /api/v1/auth/me` 응답에서 `mfaEnrollmentRequired=true`일 때
- 내부적으로는 `mfaEnabled=false`이고 `enrollmentStatus=PENDING`일 때

## 관련 화면과 엔드포인트

- 프런트 화면
  `/auth/callback`
  `/mfa/intro`
  `/mfa/setup`
- 백엔드 API
  `GET /api/v1/auth/me`
  `POST /api/v1/auth/mfa/decision`
  `POST /api/v1/auth/mfa/setup`
  `POST /api/v1/auth/mfa/enable`
- 핵심 서비스
  `AuthFacadeService`, `MfaService`, `AuthContext`, `MfaIntroPage`, `MfaSetupPage`

## 단계별 흐름

1. 사용자가 소셜 로그인에 성공하면 백엔드는 access/refresh 쿠키를 발급합니다.
2. `AuthCallbackPage`가 `GET /api/v1/auth/me`를 호출합니다.
3. `AuthFacadeService.getCurrentUser()`는 `mfaEnabled`와 `enrollmentStatus`를 계산합니다.
4. `mfaEnabled=false`이고 `enrollmentStatus=PENDING`이면 `mfaEnrollmentRequired=true`가 응답됩니다.
5. 프런트 `AuthContext`는 상태를 `mfa_enroll_required`로 바꾸고 `/mfa/intro`로 이동합니다.
6. `/mfa/intro`에서 사용자는 "지금 등록" 또는 "나중에 하기"를 선택합니다.
7. "나중에 하기"를 누르면 `POST /api/v1/auth/mfa/decision`에 `{ "decision": "DEFER" }`를 보냅니다.
8. `MfaService.deferEnrollment()`는 `user_mfa`를 생성하거나 조회한 뒤 `enrollment_status=DEFERRED`로 바꿉니다.
9. 프런트가 인증 상태를 다시 읽으면 `mfaEnrollmentRequired=false`가 되어 `/groups`로 이동합니다.
10. "지금 등록"을 누르면 `/mfa/setup`으로 이동합니다.
11. `/mfa/setup`에서는 자동 호출이 아니라 사용자가 버튼을 눌렀을 때 `POST /api/v1/auth/mfa/setup`을 호출합니다.
12. 백엔드는 Redis `auth:mfa:setup:{userId}`에 임시 secret과 만료 시각을 저장하고 `otpauthUrl`, `manualKey`, `expiresAt`를 반환합니다.
13. 사용자는 Google Authenticator에 QR 또는 수동키를 등록한 뒤, 6자리 OTP를 입력해 `POST /api/v1/auth/mfa/enable`을 호출합니다.
14. `MfaService.enable()`은 Redis setup record의 secret으로 OTP를 검증하고, `user_mfa.secret_enc`를 저장하며 `enrollment_status=ENABLED`로 변경합니다.
15. 동시에 새 백업 코드 8개를 발급해 `user_mfa_backup_code`에 저장하고, 프런트는 이 코드를 표시한 뒤 `/groups`로 이동합니다.

## 흐름 다이어그램

```mermaid
flowchart LR
    A["/auth/callback"] --> B["GET /api/v1/auth/me"]
    B --> C{"mfaEnrollmentRequired?"}
    C -- "아니오" --> D["/groups"]
    C -- "예" --> E["/mfa/intro"]
    E --> F{"사용자 선택"}
    F -- "나중에 하기" --> G["POST /api/v1/auth/mfa/decision"]
    G --> H["user_mfa.enrollment_status = DEFERRED"]
    H --> D
    F -- "지금 등록" --> I["/mfa/setup"]
    I --> J["POST /api/v1/auth/mfa/setup"]
    J --> K["Redis auth:mfa:setup:{userId} 저장"]
    K --> L["QR / manualKey 표시"]
    L --> M["POST /api/v1/auth/mfa/enable"]
    M --> N["user_mfa 활성화 + backup code 발급"]
    N --> O["백업 코드 확인"]
    O --> D
```

## 성공 분기

- `DEFER` 선택
  즉시 `DEFERRED`로 전환되고 다음부터 첫 로그인 권유 화면이 자동 표시되지 않습니다.
- OTP 등록 성공
  `ENABLED`로 전환되고 백업 코드를 받은 뒤 일반 보호 라우트로 이동합니다.

## 실패 분기

- `POST /api/v1/auth/mfa/decision`에 `DEFER` 이외 값이 오면 `INVALID_MFA_DECISION` 오류가 발생합니다.
- `POST /api/v1/auth/mfa/setup`은 로그인 쿠키와 CSRF 토큰이 모두 있어야 합니다.
- setup TTL이 만료되면 `POST /api/v1/auth/mfa/enable`에서 `MFA_SETUP_NOT_FOUND`가 발생합니다.
- OTP가 잘못되면 `INVALID_OTP_CODE`가 발생합니다.

## 상태 변화 요약

| 단계 | `user_mfa.enrollment_status` | 프런트 상태 |
| --- | --- | --- |
| 로그인 직후 | `PENDING` | `mfa_enroll_required` |
| 나중에 하기 선택 | `DEFERRED` | `authenticated` |
| QR 발급 직후 | 여전히 `PENDING` | `mfa_enroll_required` |
| OTP 등록 완료 | `ENABLED` | `authenticated` |

## 첫 로그인 권유와 수동 등록의 차이

- 첫 로그인 권유는 반드시 `/mfa/intro`를 거칩니다.
- 첫 로그인 권유에서는 "나중에 하기"가 있습니다.
- 수동 등록은 `/profile/security`에서 시작하며 `DEFERRED` 사용자도 언제든 다시 등록할 수 있습니다.

상세 응답 필드는 [../api/user.md](../api/user.md)를 참고하세요.
