# 자동이체(Auto-Transfer) API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 `{중괄호}` 항목을 실제 값으로 교체하여 작성하세요.

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/meetings/{meetingId}/auto-transfers` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | POST | `/api/v1/meetings/.../auto-transfers` | 자동 회비 이체 설정 | Y |
| 2 | DELETE | `/api/v1/meetings/.../auto-transfers/{autoTransferId}` | 자동 이체 해제 | Y |
| 3 | GET | `/api/v1/meetings/.../auto-transfers/me` | 내 이체 설정 현황 조회 | Y |

---

## API 상세

---

### 1. 자동 회비 이체 설정

**설명:** 매월 지정된 날짜에 회비를 자동으로 모임 금고로 이체하도록 설정합니다.
**인증 필요:** Y

**비즈니스 로직**
- 출금 계좌를 검증하고 배치 작업을 위한 스케줄 정보를 저장합니다.
- 최종 ERD 구조에 따라 `meeting_id`, `user_id`, `withdrawal_account`, `deposit_account` 정보를 저장합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/meetings/{meetingId}/auto-transfers`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `withdrawalAccount` | String | O | 출금 계좌 번호 (회원 개인 계좌) |
| `depositAccount` | String | O | 입금 계좌 번호 (모임 공용 계좌) |
| `transferDay` | Integer | O | 이체 일자 (1~31) |
| `transactionBalance` | Long | O | 고정 이체 금액 (transactionBalance) |

```json
{
  "withdrawalAccount": "123-444-555",
  "depositAccount": "3333-01-5399731",
  "transferDay": 5,
  "amount": 50000
}
```

---

#### 응답 (Response)

**성공 응답** `201 Created`

```json
{
  "success": true,
  "data": {
    "autoTransferId": 5
  },
  "message": "자동 이체 설정이 완료되었습니다."
}
```

---

### 2. 자동 이체 해제

**설명:** 기 설정된 자동 이체 요청을 취소합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `DELETE`
- **URI:** `/api/v1/meetings/{meetingId}/auto-transfers/{autoTransferId}`

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "자동 이체가 해제되었습니다."
}
```

---

### 3. 내 이체 설정 현황 조회

**설명:** 특정 모임에 대해 본인이 설정한 자동 이체 상세 내용을 확인합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings/{meetingId}/auto-transfers/me`

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List | 자동 이체 설정 목록 |
| `data[].autoTransferId` | Long | 자동 이체 ID |
| `data[].withdrawalAccount` | String | 출금 계좌 번호 |
| `data[].depositAccount` | String | 입금 계좌 번호 |
| `data[].amount` | Long | 이체 금액 |
| `data[].transferDay` | Integer | 이체일 |
| `data[].status` | String | 상태 (ACTIVE/INACTIVE) |

```json
{
  "success": true,
  "data": [
    {
      "autoTransferId": 5,
      "withdrawalAccount": "123-444-555",
      "depositAccount": "3333-01-5399731",
      "transactionBalance": 50000,
      "transferDay": 5,
      "status": "ACTIVE"
    }
  ],
  "message": null
}
```

---

## 4. 비즈니스 로직 및 구현 상세
1. **정기 작업(Batch)**: 매일 특정 시간에 당일이 `transferDay`인 `ACTIVE` 상태의 자동 이체 건을 수집하여 이체 API 호출.
2. **테이블 설계 최적화**: `auto_transfer` 테이블이 `meeting_id`, `user_id`와 직접 관계를 맺으며, 이체에 필요한 `withdrawal_account`, `deposit_account` 정보를 직접 보유하도록 설계됨.
3. **배치 효율성**: 배치 작업 시 복잡한 조인 없이 한 번의 쿼리로 SSAFY 이체 API(`updateDemandDepositAccountTransfer`) 호출에 필요한 모든 필수값(`withdrawalAccountNo`, `depositAccountNo`, `transactionBalance`)을 확보함.

## 5. 예외 및 에러 처리
| 에러 코드 | HTTP 상태 | 메시지 | 발생 상황 |
| :--- | :--- | :--- | :--- |
| AUTO_001 | 404 | 자동 이체 설정을 찾을 수 없습니다. | 존재하지 않는 autoTransferId |
| AUTO_002 | 400 | 잘못된 이체 일자입니다. | 1~31 범위를 벗어남 |
| AUTO_003 | 400 | 중복된 설정이 존재합니다. | 이미 해당 모임에 자동 이체 설정됨 |
