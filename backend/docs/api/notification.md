# 알림(Notification) API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 `{중괄호}` 항목을 실제 값으로 교체하여 작성하세요.

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/notifications` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | GET | `/api/v1/notifications` | 내 알림 목록 조회 | Y |
| 2 | PATCH | `/api/v1/notifications/{notificationId}/read` | 알림 읽음 처리 | Y |
| 3 | PATCH | `/api/v1/notifications/read-all` | 모든 알림 읽음 처리 | Y |

---

## API 상세

---

### 1. 내 알림 목록 조회

**설명:** 사용자가 수신한 푸시 알림 및 서비스 메시지를 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- `notification` 테이블에서 최신순으로 데이터를 가져옵니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/notifications`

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
| `data` | List<Object> | 알림 리스트 |
| `data[].notificationId` | Long | 알림 ID |
| `data[].type` | String | 알림 유형 |
| `data[].title` | String | 알림 제목 |
| `data[].body` | String | 알림 내용 |
| `data[].isRead` | Boolean | 읽음 여부 |

```json
{
  "success": true,
  "data": [
    {
      "notificationId": 1,
      "type": "DUES_REQUEST",
      "title": "공지",
      "body": "회비 납부 부탁드립니다.",
      "isRead": false
    }
  ],
  "message": null
}
```

---

### 2. 알림 읽음 처리

**설명:** 특정 알림의 상태를 읽음으로 변경합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `PATCH`
- **URI:** `/api/v1/notifications/{notificationId}/read`

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "알림이 읽음 처리되었습니다."
}
```

---

### 3. 모든 알림 읽음 처리

**설명:** 보지 않은 모든 알림을 한꺼번에 읽음 상태로 업데이트합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `PATCH`
- **URI:** `/api/v1/notifications/read-all`

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "모든 알림이 읽음 처리되었습니다."
}
```

---
