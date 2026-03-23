# {도메인명} API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 `{중괄호}` 항목을 실제 값으로 교체하여 작성하세요.

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/{domain}` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | GET | `/api/v1/{domain}` | {API 설명} | Y |
| 2 | POST | `/api/v1/{domain}` | {API 설명} | Y |
| 3 | PUT | `/api/v1/{domain}/{id}` | {API 설명} | Y |
| 4 | DELETE | `/api/v1/{domain}/{id}` | {API 설명} | Y |

---

## API 상세

---

### 1. {API명}

**설명:** {이 API가 수행하는 동작에 대한 간략한 설명}
**인증 필요:** Y / N

**비즈니스 로직**
- {핵심 처리 단계 또는 조건 — 예: 잔액 부족 시 예외 발생}
- {예: 모임장만 호출 가능}

#### 요청 (Request)

- **Method:** `GET` / `POST` / `PUT` / `DELETE`
- **URI:** `/api/v1/{domain}/{path}`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Authorization | `Bearer {accessToken}` | O |
| Content-Type | `application/json` | O |

**Path Variables** _(없을 경우 섹션 삭제)_

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `id` | Long | O | {설명} |

**Query Parameters** _(없을 경우 섹션 삭제)_

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `page` | Integer | X | 페이지 번호 (기본값: 0) |
| `size` | Integer | X | 페이지 크기 (기본값: 20) |

**Request Body** _(GET/DELETE 등 body 없을 경우 섹션 삭제)_

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `fieldName` | String | O | {설명} |
| `fieldName2` | Integer | X | {설명} |

```json
{
  "fieldName": "예시값",
  "fieldName2": 0
}
```

---

#### 연동 SSAFY API _(없을 경우 섹션 삭제)_

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `/ssafy/api/v1/{ssafyEndpoint}` | {SSAFY API 설명} |

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | Object | 응답 데이터 |
| `data.fieldName` | String | {설명} |
| `message` | String \| null | 부가 메시지 (없을 경우 `null`) |

```json
{
  "success": true,
  "data": {
    "fieldName": "예시값"
  },
  "message": null
}
```

**에러 응답**

| HTTP 상태 | 에러 코드 | 설명 |
|----------|---------|------|
| `400` | `INVALID_REQUEST` | 잘못된 요청 파라미터 |
| `401` | `UNAUTHORIZED` | 인증 토큰 없음 또는 만료 |
| `403` | `FORBIDDEN` | 접근 권한 없음 |
| `404` | `{DOMAIN}_NOT_FOUND` | 리소스를 찾을 수 없음 |
| `409` | `{DOMAIN}_CONFLICT` | 리소스 충돌 |
| `500` | `INTERNAL_SERVER_ERROR` | 서버 내부 오류 |

```json
{
  "error": {
    "code": "에러_코드",
    "status": 400,
    "message": "에러 설명 메시지",
    "timestamp": "2024-01-01T00:00:00",
    "path": "/api/v1/{domain}/{path}"
  }
}
```

---

### 2. {API명}

> 위 구조를 반복하여 작성

---
