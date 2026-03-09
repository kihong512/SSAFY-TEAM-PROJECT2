# 사용자(Member) API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 `{중괄호}` 항목을 실제 값으로 교체하여 작성하세요.

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/auth`, `/api/v1/members` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | POST | `/oauth2/authorization/{provider}` | 소셜 로그인 시작 | N |
| 2 | POST | `/api/v1/auth/logout` | 로그아웃 | Y |
| 3 | DELETE | `/api/v1/members` | 회원 탈퇴 | Y |

---

## API 상세

---

### 1. 소셜 로그인 시작

**설명:** Google 또는 Kakao 계정을 통한 OAuth2 로그인을 시작합니다.
**인증 필요:** N

**비즈니스 로직**
- 백엔드에서 설정된 OAuth2 제공자(provider)의 인증 페이지로 리다이렉트합니다.
- 인증 성공 시 JWT 토큰을 발급하거나 세션을 생성합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/oauth2/authorization/{provider}`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Content-Type | `application/json` | O |

**Path Variables**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `provider` | String | O | `google` 또는 `kakao` |

---

#### 응답 (Response)

**성공 응답** `302 Found`
- OAuth2 인증 페이지로 리다이렉트됩니다.

**에러 응답**

| HTTP 상태 | 에러 코드 | 설명 |
|----------|---------|------|
| `400` | `INVALID_PROVIDER` | 지원하지 않는 로그인 제공자 |

```json
{
  "error": {
    "code": "INVALID_PROVIDER",
    "status": 400,
    "message": "지원하지 않는 로그인 제공자입니다.",
    "timestamp": "2024-01-01T00:00:00",
    "path": "/oauth2/authorization/unknown"
  }
}
```

---

### 2. 로그아웃

**설명:** 현재 세션을 종료하고 토큰을 무효화합니다.
**인증 필요:** Y

**비즈니스 로직**
- 클라이언트의 인증 토큰(또는 세션)을 서버에서 무효화 처리합니다.
- 리프레시 토큰이 있는 경우 DB 또는 Redis에서 삭제합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/auth/logout`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Authorization | `Bearer {accessToken}` | O |

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | Object | null |
| `message` | String \| null | 부가 메시지 (없을 경우 `null`) |

```json
{
  "success": true,
  "data": null,
  "message": "로그아웃 성공"
}
```

---

### 3. 회원 탈퇴

**설명:** 서비스 이용을 중단하고 회원 정보를 삭제합니다.
**인증 필요:** Y

**비즈니스 로직**
- 해당 사용자의 정보를 `user` 테이블에서 삭제하거나 비활성화 처리합니다.
- 연관된 데이터(가입된 모임 등)의 정리가 필요할 수 있습니다.

#### 요청 (Request)

- **Method:** `DELETE`
- **URI:** `/api/v1/members`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Authorization | `Bearer {accessToken}` | O |

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | Object | null |
| `message` | String \| null | 부가 메시지 (없을 경우 `null`) |

```json
{
  "success": true,
  "data": null,
  "message": "탈퇴 완료"
}
```

---
