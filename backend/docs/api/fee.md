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

### 2. 정산 이벤트 생성 (회비 요청)

**설명:** 비정기 모임에서 방장이 회비를 요청합니다. 분배 방식(균등/랜덤/N명 구제)에 따라 멤버별 금액이 결정됩니다.
**인증 필요:** Y (LEADER만 가능)

**비즈니스 로직**
- 정산 멤버들에게 알림을 발송하고 `fee_event` 및 `member_fee` 레코드를 생성합니다.
- 분배 유형별 로직:
  - **EQUAL (균등 분배):** `totalAmount / targetMemberIds.length`로 균등하게 분배합니다.
  - **RANDOM (랜덤 분배):** 프론트에서 각 멤버별 금액을 계산하여 `memberAmounts`로 전달합니다. 금액 합계가 `totalAmount`와 일치해야 합니다.
  - **RESCUE (N명 구제):** `rescueMemberIds`에 해당하는 멤버를 제외하고, 나머지 멤버에게 균등 분배합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/meetings/{meetingId}/settlements`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `totalAmount` | Long | O | 총 정산 금액 |
| `description` | String | O | 정산 목적 |
| `type` | String | O | 정산 방식 (`EQUAL` / `RANDOM` / `RESCUE`) |
| `targetMemberIds` | List&lt;Long&gt; | O | 대상 멤버 ID 리스트 |
| `memberAmounts` | List&lt;Object&gt; | X | RANDOM 타입 시 필수. 프론트에서 계산한 멤버별 금액 |
| `memberAmounts[].memberId` | Long | - | 멤버 ID |
| `memberAmounts[].amount` | Long | - | 해당 멤버의 분배 금액 |
| `rescueMemberIds` | List&lt;Long&gt; | X | RESCUE 타입 시 필수. 구제(면제) 대상 멤버 ID 리스트 |

**EQUAL (균등 분배) 예시**

```json
{
  "totalAmount": 100000,
  "description": "점심 식사",
  "type": "EQUAL",
  "targetMemberIds": [1, 2, 3, 4]
}
```

**RANDOM (랜덤 분배) 예시**

> 프론트에서 총액의 %를 랜덤으로 계산하여 멤버별 금액을 전달합니다.

```json
{
  "totalAmount": 100000,
  "description": "저녁 회식",
  "type": "RANDOM",
  "targetMemberIds": [1, 2, 3, 4],
  "memberAmounts": [
    { "memberId": 1, "amount": 35000 },
    { "memberId": 2, "amount": 25000 },
    { "memberId": 3, "amount": 22000 },
    { "memberId": 4, "amount": 18000 }
  ]
}
```

**RESCUE (N명 구제) 예시**

> `rescueMemberIds`에 해당하는 멤버는 면제, 나머지가 균등 분배합니다.

```json
{
  "totalAmount": 100000,
  "description": "카페 투어",
  "type": "RESCUE",
  "targetMemberIds": [1, 2, 3, 4],
  "rescueMemberIds": [3]
}
```

---

#### 응답 (Response)

**성공 응답** `201 Created`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 |
| `data.feeEventId` | Long | 생성된 정산 이벤트 ID |
| `data.memberFees` | List&lt;Object&gt; | 멤버별 분배 결과 |
| `data.memberFees[].memberId` | Long | 멤버 ID |
| `data.memberFees[].amount` | Long | 분배된 금액 |

```json
{
  "success": true,
  "data": {
    "feeEventId": 10,
    "memberFees": [
      { "memberId": 1, "amount": 35000 },
      { "memberId": 2, "amount": 25000 },
      { "memberId": 3, "amount": 22000 },
      { "memberId": 4, "amount": 18000 }
    ]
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

**설명:** 특정 멤버가 정산 금액을 송금하여 납부를 완료합니다. 백엔드에서 실시간 이체를 수행하며, 마지막 멤버일 경우 전체 정산 이벤트가 자동으로 종료됩니다.
**인증 필요:** Y (본인 또는 모임장)

**비즈니스 로직**
1. 입력받은 `withdrawalAccountNo`가 해당 멤버의 소유인지 검증합니다.
2. 멤버의 개인 계좌에서 모임 공용 계좌로 금액을 이체(SSAFY API)합니다.
3. 이체 성공 시 멤버의 정산 상태를 `COMPLETED`로 변경합니다.
4. **자동 종료**: 해당 정산 이벤트의 모든 멤버가 납부를 완료했다면, 전체 정산 이벤트(`fee_event`)를 자동으로 `COMPLETED` 처리하고 알림을 발송합니다.

#### 요청 (Request)

- **Method:** `PATCH`
- **URI:** `/api/v1/meetings/{meetingId}/settlements/{feeEventId}/members/{memberId}`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `withdrawalAccountNo` | String | O | 출금할 본인의 개인 계좌번호 |

```json
{
  "withdrawalAccountNo": "123-456-789012"
}
```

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
