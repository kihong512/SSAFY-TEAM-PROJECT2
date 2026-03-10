# 회비/정산(Fee/Settlement) API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 `{중괄호}` 항목을 실제 값으로 교체하여 작성하세요.

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | GET | `/api/v1/meetings/{meetingId}/fees` | 회비 현황 조회 | Y |
| 2 | POST | `/api/v1/meetings/{meetingId}/settlements` | 정산 이벤트(N빵 등) 생성 | Y |
| 3 | PATCH | `/api/v1/meetings/{meetingId}/settlements/{feeEventId}/complete` | 전체 정산 완료(종료) 처리 | Y |
| 4 | PATCH | `/api/v1/meetings/{meetingId}/settlements/{feeEventId}/members/{memberId}` | 멤버별 정산 완료 처리 | Y |

---

## API 상세

---

### 1. 회비 현황 조회

**설명:** 모임원들의 월별 회비 납부 상태를 확인합니다.
**인증 필요:** Y

**비즈니스 로직**
- `member_fee` 테이블에서 특정 모임과 기간의 데이터를 필터링합니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings/{meetingId}/fees`

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List<Object> | 납부 현황 리스트 |
| `data[].userName` | String | 멤버 이름 |
| `data[].amount` | Long | 금액 |
| `data[].status` | String | 상태 (PENDING/COMPLETED) |

```json
{
  "success": true,
  "data": [
    {
      "userName": "김싸피",
      "amount": 30000,
      "status": "COMPLETED"
    },
    {
      "userName": "이싸피",
      "amount": 30000,
      "status": "PENDING"
    }
  ],
  "message": null
}
```

---

### 2. 정산 이벤트 생성

**설명:** 특정 지출을 n분의 1 등으로 멤버들에게 정산 요청합니다.
**인증 필요:** Y

**비즈니스 로직**
- 정산 멤버들에게 알림을 발송하고 `fee_event` 및 `member_fee` 레코드를 생성합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/meetings/{meetingId}/settlements`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `totalAmount` | Long | O | 총 정산 금액 |
| `description` | String | O | 정산 목적 |
| `type` | String | O | 정산 방식 (EQUAL/RANDOM 등) |
| `targetMemberIds` | List<Long> | O | 대상 멤버 리스트 |

```json
{
  "totalAmount": 100000,
  "description": "점심 식사",
  "type": "EQUAL",
  "targetMemberIds": [1, 2, 3]
}
```

---

#### 응답 (Response)

**성공 응답** `201 Created`

```json
{
  "success": true,
  "data": {
    "feeEventId": 10
  },
  "message": "정산 요청이 생성되었습니다."
}
```

---

### 3. 전체 정산 완료(종료) 처리

**설명:** 모임장이 수동으로 또는 시스템이 자동으로 모든 입금을 확인하여 정산 이벤트를 최종 종료합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `PATCH`
- **URI:** `/api/v1/meetings/{meetingId}/settlements/{feeEventId}/complete`

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "정산 이벤트가 종료되었습니다."
}
```

---

### 4. 멤버별 정산 완료 처리

**설명:** 특정 멤버가 정산 금액을 송금했음을 확인하여 해당 멤버의 정산 상태를 `COMPLETED`로 변경합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `PATCH`
- **URI:** `/api/v1/meetings/{meetingId}/settlements/{feeEventId}/members/{memberId}`

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "해당 멤버의 정산이 완료 처리되었습니다."
}
```

---
