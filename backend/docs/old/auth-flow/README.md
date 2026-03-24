# 로그인/MFA 흐름 문서

## 목적

이 폴더는 `backend/docs/api/user.md`의 요청/응답 명세를 보완하는 흐름 분석 문서 모음입니다.
여기서는 "어떤 조건에서 어떤 화면과 API로 분기되는지"를 구현 기준으로 설명합니다.

상세 파라미터와 에러 응답 형식은 [../api/user.md](../api/user.md)를 참고하세요.

## 문서 맵

- [소셜 로그인 흐름](./social-login-flow.md)
- [첫 로그인 MFA 등록 권유 흐름](./mfa-enrollment-flow.md)
- [MFA 로그인 챌린지 흐름](./mfa-login-challenge-flow.md)
- [내정보 보안 페이지 MFA 관리 흐름](./mfa-management-flow.md)

## 인증 구성요소

- 백엔드 진입점
  `AuthController`, `AuthFacadeService`, `SocialAuthService`, `MfaService`, `AuthSessionService`, `OAuth2LoginSuccessHandler`
- 프런트 진입점
  `authApi`, `AuthContext`, `AuthRoutes`, `AuthCallbackPage`, `MfaIntroPage`, `MfaSetupPage`, `MfaVerifyPage`, `ProfileSecurityPage`
- 인증 방식
  Google/Kakao OAuth2 + 쿠키 기반 JWT + Google OTP(TOTP)
- 공통 응답 형식
  모든 인증 API는 `ApiResponse<T>`를 사용합니다.

## 쿠키와 토큰

| 이름 | 역할 | 발급 시점 |
| --- | --- | --- |
| `tt_access_token` | API 인증용 Access JWT | 일반 로그인 완료 또는 MFA 검증 완료 후 |
| `tt_refresh_token` | 세션 갱신용 Refresh JWT | 일반 로그인 완료 또는 MFA 검증 완료 후 |
| `tt_mfa_challenge` | 로그인 2차 인증 진행 상태 식별자 | MFA 활성 사용자 로그인 성공 직후 |
| `tt_trusted_device` | 신뢰 기기 식별용 원문 토큰 | MFA 검증 시 `rememberDevice=true`인 경우 |
| `XSRF-TOKEN` | CSRF 방어용 토큰 | `GET /api/v1/auth/csrf` 또는 CSRF 필터 처리 시 |

JWT 클레임은 `sub=userId`, `sid=sessionId`, `type`, `provider`를 기준으로 구성됩니다.
Refresh JWT만 `jti(refreshId)`를 가집니다.

## 저장소 사용 방식

| 저장 위치 | 키 또는 테이블 | 용도 |
| --- | --- | --- |
| Redis | `auth:refresh:{sessionId}` | Refresh 세션, 직전 refresh grace 처리 |
| Redis | `auth:mfa:challenge:{challengeId}` | 로그인 중 MFA 챌린지 TTL 상태 |
| Redis | `auth:mfa:setup:{userId}` | MFA 설정 직전 임시 secret과 만료 시각 |
| DB | `user` | 소셜 로그인 사용자 기본 정보와 `user_key` |
| DB | `user_mfa` | MFA 활성화 상태와 `enrollment_status`, 암호화된 secret |
| DB | `user_mfa_backup_code` | 일회용 백업 코드 해시 |
| DB | `user_mfa_trusted_device` | 신뢰 기기 해시 토큰과 만료 시각 |

## CSRF와 Origin 검증

- 인증은 쿠키 기반이라 변경 요청(`POST`, `PUT`, `PATCH`, `DELETE`)에 CSRF 검증이 적용됩니다.
- 백엔드는 `XSRF-TOKEN` 쿠키와 `X-CSRF-TOKEN` 헤더를 사용합니다.
- 프런트 `authApi`는 변경 요청 전에 `GET /api/v1/auth/csrf`를 호출해 토큰을 준비합니다.
- `OriginValidationFilter`는 `app.frontend.allowed-origins`를 기준으로 요청 출처를 검사합니다.
- OAuth2 진입 경로(`/oauth2/**`, `/login/oauth2/**`)는 CSRF 예외 경로입니다.

## 프런트 인증 상태

| 상태 | 의미 | 대표 이동 경로 |
| --- | --- | --- |
| `loading` | 인증 상태 확인 중 | 앱 시작 직후, `/auth/callback` 처리 중 |
| `unauthenticated` | 로그인되지 않음 | `/onboarding`, `/login` |
| `mfa_pending` | 로그인은 되었지만 2차 인증 대기 | `/mfa/verify` |
| `mfa_enroll_required` | 로그인 완료, 첫 등록 권유 필요 | `/mfa/intro`, `/mfa/setup` |
| `authenticated` | 서비스 사용 가능 | `/groups` 및 보호 라우트 |

## 상위 상태 흐름

```mermaid
flowchart LR
    A["소셜 로그인 시작"] --> B["백엔드 OAuth2 성공 처리"]
    B --> C{"MFA 활성 + 신뢰 기기 유효?"}
    C -- "예" --> D["access/refresh 쿠키 발급"]
    C -- "아니오" --> E{"MFA 활성?"}
    E -- "예" --> F["mfa challenge 쿠키 발급"]
    E -- "아니오" --> D
    D --> G["/auth/callback 에서 /api/v1/auth/me 확인"]
    F --> H["/auth/callback 에서 /api/v1/auth/mfa/challenge 확인"]
    G --> I{"mfaEnrollmentRequired?"}
    I -- "예" --> J["MFA_ENROLL_REQUIRED -> /mfa/intro"]
    I -- "아니오" --> K["AUTHENTICATED -> /groups"]
    H --> L["MFA_PENDING -> /mfa/verify"]
```

## 첫 로그인 권유와 수동 등록의 차이

- 첫 로그인 권유 흐름은 `mfaEnrollmentRequired=true`일 때만 진입합니다.
- 첫 로그인 권유에서는 `/mfa/intro`에서 "지금 등록"과 "나중에 하기"를 선택합니다.
- 수동 등록 흐름은 이미 로그인된 사용자가 `/profile/security`에서 직접 시작합니다.
- MFA를 비활성화하면 상태는 `PENDING`으로 돌아가지 않고 `DEFERRED`가 되어 첫 로그인 권유 화면이 다시 자동 표시되지 않습니다.
