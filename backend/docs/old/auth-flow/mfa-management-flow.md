# 내정보 보안 페이지 MFA 관리 흐름

## 목적

로그인된 사용자가 `/profile/security`에서 MFA 상태를 확인하고,
수동 등록, 백업 코드 재발급, 비활성화를 수행하는 흐름을 설명합니다.

## 언제 진입하는가

- 이미 `authenticated` 상태인 사용자가 내정보 보안 페이지에 들어갈 때
- 첫 로그인 권유를 건너뛴 사용자도 이 경로에서 다시 MFA를 등록할 수 있습니다.

## 관련 화면과 엔드포인트

- 프런트 화면
  `/profile/security`
- 백엔드 API
  `GET /api/v1/auth/mfa/status`
  `POST /api/v1/auth/mfa/setup`
  `POST /api/v1/auth/mfa/enable`
  `POST /api/v1/auth/mfa/backup-codes/regenerate`
  `POST /api/v1/auth/mfa/disable`
- 핵심 서비스
  `MfaService`, `AuthContext`, `ProfileSecurityPage`, `MfaSetupPanel`

## 단계별 흐름

1. 사용자가 `/profile/security`에 진입하면 `ProfileSecurityPage`가 `GET /api/v1/auth/mfa/status`를 호출합니다.
2. 백엔드는 현재 MFA 활성 여부, `enrollmentStatus`, 남은 백업 코드 수, trusted device 지원 여부를 반환합니다.
3. MFA가 비활성화되어 있으면 사용자는 "등록 시작" 버튼으로 `POST /api/v1/auth/mfa/setup`을 호출할 수 있습니다.
4. setup 응답은 첫 로그인 권유 흐름과 동일하게 `otpauthUrl`, `manualKey`, `expiresAt`를 반환합니다.
5. 사용자가 OTP를 입력하고 `POST /api/v1/auth/mfa/enable`을 호출하면 MFA가 활성화되고 새 백업 코드가 내려옵니다.
6. 프런트는 상태를 다시 불러오고 `AuthContext.refreshAuthState()`도 갱신해 현재 사용자 정보와 일치시킵니다.
7. MFA가 이미 활성화되어 있으면 백업 코드 재발급과 비활성화 기능이 표시됩니다.
8. 백업 코드 재발급은 현재 OTP를 받아 `POST /api/v1/auth/mfa/backup-codes/regenerate`를 호출합니다.
9. 비활성화는 현재 OTP를 받아 `POST /api/v1/auth/mfa/disable`을 호출합니다.
10. `MfaService.disable()`은 `user_mfa.secret_enc`를 제거하고 상태를 `DEFERRED`로 바꾸며, 기존 백업 코드와 신뢰 기기를 함께 정리합니다.
11. 비활성화 후 프런트는 상태와 인증 정보를 다시 읽고, 첫 로그인 권유 화면 없이 계속 일반 로그인 상태를 유지합니다.

## 흐름 다이어그램

```mermaid
flowchart TD
    A["/profile/security 진입"] --> B["GET /api/v1/auth/mfa/status"]
    B --> C{"MFA enabled?"}
    C -- "아니오" --> D["등록 시작 버튼"]
    D --> E["POST /api/v1/auth/mfa/setup"]
    E --> F["QR / manualKey 표시"]
    F --> G["POST /api/v1/auth/mfa/enable"]
    G --> H["상태 갱신 + 백업 코드 표시"]
    C -- "예" --> I["백업 코드 재발급 / 비활성화 영역 표시"]
    I --> J["POST /api/v1/auth/mfa/backup-codes/regenerate"]
    I --> K["POST /api/v1/auth/mfa/disable"]
    J --> L["새 백업 코드 표시"]
    K --> M["상태 DEFERRED로 전환"]
```

## 성공 분기

- 수동 등록 성공
  `ENABLED` 상태가 되고 백업 코드가 새로 발급됩니다.
- 백업 코드 재발급 성공
  기존 코드는 모두 폐기되고 새 코드 묶음만 유효합니다.
- 비활성화 성공
  `DEFERRED` 상태가 되며, 이후에도 사용자는 필요할 때 다시 등록할 수 있습니다.

## 실패 분기

- 상태 조회는 인증 쿠키가 없으면 401이 발생합니다.
- setup, enable, regenerate, disable은 모두 CSRF 토큰과 인증 쿠키가 필요합니다.
- 잘못된 OTP를 입력하면 활성화, 재발급, 비활성화 모두 실패합니다.
- 이미 MFA가 켜져 있을 때 다시 setup을 시작하면 `MFA_ALREADY_ENABLED`가 발생합니다.
- MFA가 꺼져 있는데 재발급 또는 비활성화를 시도하면 `MFA_NOT_ENABLED`가 발생합니다.

## 상태 변화 요약

| 액션 | `user_mfa.enrollment_status` | 부가 변화 |
| --- | --- | --- |
| 첫 수동 등록 시작 | `PENDING` 또는 `DEFERRED` 유지 | Redis setup record 생성 |
| 수동 등록 완료 | `ENABLED` | secret 저장, 백업 코드 발급 |
| 백업 코드 재발급 | `ENABLED` 유지 | 기존 코드 폐기, 새 코드 저장 |
| MFA 비활성화 | `DEFERRED` | secret 제거, 백업 코드/신뢰 기기 삭제 |

## 첫 로그인 권유 흐름과의 차이

- 이 흐름은 `/mfa/intro` 없이 바로 보안 페이지에서 시작합니다.
- "나중에 하기" 같은 권유용 선택지는 없습니다.
- 사용자가 의도적으로 진입한 관리 화면이므로 현재 상태 조회와 유지보수 기능이 함께 제공됩니다.

상세 응답 필드는 [../api/user.md](../api/user.md)를 참고하세요.
