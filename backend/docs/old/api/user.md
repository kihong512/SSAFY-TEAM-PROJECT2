# 사용자(Auth) API

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/auth` |
| 인증 방식 | 쿠키 기반 JWT (`tt_access_token`, `tt_refresh_token`) |
| MFA 방식 | Google Authenticator OTP + 백업 코드 + 신뢰 기기 |
| CSRF | `XSRF-TOKEN` 쿠키 + `X-CSRF-TOKEN` 헤더 |
| 공통 응답 | `ApiResponse<T>` |

## 로그인 흐름

1. `GET /oauth2/authorization/{provider}` 로 소셜 로그인을 시작한다.
2. OAuth2 성공 시 백엔드는 사용자 upsert와 SSAFY `user_key` 확보를 수행한다.
3. MFA 활성 사용자이며 신뢰 기기가 아니면 `tt_mfa_challenge` 쿠키만 발급하고 프런트 `/auth/callback` 으로 리다이렉트한다.
4. MFA 미활성 사용자면 access/refresh 쿠키를 발급하고, 첫 로그인 권유 대상이면 `mfaEnrollmentRequired=true` 상태로 응답한다.

지원 provider:
- `google`
- `kakao`

## 엔드포인트 목록

| Method | URI | 설명 | 인증 필요 |
|--------|-----|------|-----------|
| `GET` | `/oauth2/authorization/{provider}` | 소셜 로그인 시작 | N |
| `GET` | `/api/v1/auth/me` | 현재 로그인 사용자 조회 | Y |
| `POST` | `/api/v1/auth/refresh` | refresh 토큰으로 세션 재발급 | N |
| `POST` | `/api/v1/auth/logout` | 로그아웃 | N |
| `GET` | `/api/v1/auth/mfa/challenge` | 로그인 중 MFA challenge 상태 조회 | N |
| `POST` | `/api/v1/auth/mfa/verify` | 로그인 중 OTP/백업코드 검증 | N |
| `GET` | `/api/v1/auth/mfa/status` | MFA 상태 조회 | Y |
| `POST` | `/api/v1/auth/mfa/setup` | MFA setup QR/수동키 발급 | Y |
| `POST` | `/api/v1/auth/mfa/enable` | OTP 검증 후 MFA 활성화 | Y |
| `POST` | `/api/v1/auth/mfa/backup-codes/regenerate` | 백업 코드 재발급 | Y |
| `POST` | `/api/v1/auth/mfa/disable` | MFA 비활성화 | Y |
| `POST` | `/api/v1/auth/mfa/decision` | 첫 로그인 MFA 권유에서 나중에 하기 저장 | Y |
| `DELETE` | `/api/v1/auth/withdrawal` | 회원 탈퇴 | Y |

## 상세 API

### 1. 소셜 로그인 시작

- Method: `GET`
- URI: `/oauth2/authorization/{provider}`

성공:
- `302 Found`

실패:
- `INVALID_PROVIDER`

### 2. 현재 로그인 사용자 조회

- Method: `GET`
- URI: `/api/v1/auth/me`

성공 예시:

```json
{
  "success": true,
  "data": {
    "userId": 1,
    "name": "홍길동",
    "email": "user@example.com",
    "provider": "google",
    "profileImg": "https://...",
    "mfaEnabled": false,
    "mfaEnrollmentRequired": true,
    "enrollmentStatus": "PENDING"
  }
}
```

### 3. 토큰 재발급

- Method: `POST`
- URI: `/api/v1/auth/refresh`
- 필요 쿠키: `tt_refresh_token`
- 필요 헤더: `X-CSRF-TOKEN`

성공 시 access/refresh 쿠키를 회전 발급하고 `data` 는 `null` 이다.

실패:
- `INVALID_REFRESH_TOKEN`

### 4. 로그아웃

- Method: `POST`
- URI: `/api/v1/auth/logout`
- 필요 헤더: `X-CSRF-TOKEN`

동작:
- Redis refresh 세션 삭제
- `tt_access_token`, `tt_refresh_token`, `tt_mfa_challenge`, `XSRF-TOKEN` 제거

### 5. MFA challenge 조회

- Method: `GET`
- URI: `/api/v1/auth/mfa/challenge`

성공 예시:

```json
{
  "success": true,
  "data": {
    "challengeActive": true,
    "provider": "google",
    "expiresAt": "2026-03-11T05:30:00Z"
  }
}
```

challenge 가 없거나 만료되면:

```json
{
  "success": true,
  "data": {
    "challengeActive": false,
    "provider": null,
    "expiresAt": null
  }
}
```

### 6. MFA 로그인 검증

- Method: `POST`
- URI: `/api/v1/auth/mfa/verify`
- 필요 쿠키: `tt_mfa_challenge`
- 필요 헤더: `X-CSRF-TOKEN`

요청 예시:

```json
{
  "code": "123456",
  "method": "otp",
  "rememberDevice": true
}
```

`method` 값:
- `otp`
- `backup`

성공 시:
- access/refresh 쿠키 발급
- `rememberDevice=true` 이면 `tt_trusted_device` 쿠키 발급
- challenge 삭제

실패:
- `MFA_CHALLENGE_EXPIRED`
- `INVALID_OTP_CODE`
- `INVALID_BACKUP_CODE`

### 7. MFA 상태 조회

- Method: `GET`
- URI: `/api/v1/auth/mfa/status`

성공 예시:

```json
{
  "success": true,
  "data": {
    "enabled": true,
    "enrollmentStatus": "ENABLED",
    "backupCodesRemaining": 8,
    "trustedDeviceSupported": true
  }
}
```

### 8. MFA setup 시작

- Method: `POST`
- URI: `/api/v1/auth/mfa/setup`
- 필요 헤더: `X-CSRF-TOKEN`

성공 예시:

```json
{
  "success": true,
  "data": {
    "otpauthUrl": "otpauth://totp/Ttomodachi:user@example.com?...",
    "manualKey": "ABCD-EFGH-IJKL-MNOP",
    "expiresAt": "2026-03-11T05:30:00Z"
  }
}
```

실패:
- `MFA_ALREADY_ENABLED`

### 9. MFA 활성화

- Method: `POST`
- URI: `/api/v1/auth/mfa/enable`
- 필요 헤더: `X-CSRF-TOKEN`

요청:

```json
{
  "code": "123456"
}
```

응답:

```json
{
  "success": true,
  "data": {
    "recoveryCodes": [
      "TTMO-ABCD-EFGH",
      "TTMO-JKLM-NPQR"
    ]
  }
}
```

실패:
- `MFA_SETUP_NOT_FOUND`
- `INVALID_OTP_CODE`

### 10. 백업 코드 재발급

- Method: `POST`
- URI: `/api/v1/auth/mfa/backup-codes/regenerate`
- 필요 헤더: `X-CSRF-TOKEN`

요청:

```json
{
  "code": "123456"
}
```

응답은 `recoveryCodes` 목록을 반환한다.

### 11. MFA 비활성화

- Method: `POST`
- URI: `/api/v1/auth/mfa/disable`
- 필요 헤더: `X-CSRF-TOKEN`

요청:

```json
{
  "code": "123456"
}
```

성공 시:
- OTP secret 제거
- enrollment 상태를 `DEFERRED` 로 저장
- 백업 코드, 신뢰 기기 삭제

### 12. 첫 로그인 MFA 권유 결정 저장

- Method: `POST`
- URI: `/api/v1/auth/mfa/decision`
- 필요 헤더: `X-CSRF-TOKEN`

요청:

```json
{
  "decision": "DEFER"
}
```

성공 시:
- `enrollmentStatus` 를 `DEFERRED` 로 저장
- 이후 첫 로그인 권유 화면은 자동으로 다시 노출되지 않음

실패:
- `INVALID_MFA_DECISION`

## 에러 코드

인증 관련 주요 에러:

| 코드 | 설명 |
|------|------|
| `UNAUTHORIZED` | 인증이 필요함 |
| `INVALID_PROVIDER` | 지원하지 않는 소셜 로그인 제공자 |
| `SOCIAL_EMAIL_REQUIRED` | 소셜 계정 이메일 없음 |
| `TOKEN_EXPIRED` | access token 만료 |
| `INVALID_REFRESH_TOKEN` | refresh token 검증 실패 |
| `MFA_CHALLENGE_EXPIRED` | 로그인 중 MFA challenge 만료 |
| `MFA_ALREADY_ENABLED` | 이미 MFA 활성화됨 |
| `MFA_NOT_ENABLED` | MFA 비활성 상태 |
| `INVALID_OTP_CODE` | OTP 코드 불일치 |
| `INVALID_BACKUP_CODE` | 백업 코드 불일치 |
| `MFA_SETUP_NOT_FOUND` | MFA setup 세션 없음 |
| `INVALID_MFA_DECISION` | 허용되지 않은 MFA decision |
### 13. 회원 탈퇴

- Method: `DELETE`
- URI: `/api/v1/auth/withdrawal`
- 필요 헤더: `X-CSRF-TOKEN`

동작:
- 사용자의 모든 개인 정보 및 연동 데이터 삭제 (또는 비식별화)
- Redis 세션 및 쿠키 만료 처리

성공 응답:

```json
{
  "success": true,
  "data": null,
  "message": "회원 탈퇴가 완료되었습니다."
}
```
