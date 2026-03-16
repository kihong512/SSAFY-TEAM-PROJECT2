# 자동이체(Auto-Transfer) API

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/auto-transfers` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | GET | `/api/v1/auto-transfers` | 내 자동이체 목록 조회 | Y |
| 2 | POST | `/api/v1/auto-transfers` | 자동이체 설정 | Y |
| 3 | DELETE | `/api/v1/auto-transfers/{autoTransferId}` | 자동이체 취소 | Y |

---

## API 상세

---

### 1. 내 자동이체 목록 조회

**설명:** 현재 로그인한 사용자가 등록한 모든 자동이체 목록을 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- `auto_transfer` 테이블에서 현재 사용자의 `ACTIVE` 상태 자동이체 목록을 조회합니다.
- 모임 계좌로 설정된 건은 해당 모임 이름을 함께 반환합니다.
- 직접 입력 계좌로 설정된 건은 `meetingName`이 `null`입니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/auto-transfers`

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
| `data` | List&lt;Object&gt; | 자동이체 목록 |
| `data[].autoTransferId` | Long | 자동이체 ID |
| `data[].meetingName` | String | 모임 이름 (모임 계좌인 경우, 직접 입력 시 `null`) |
| `data[].depositAccount` | String | 입금 계좌 번호 |
| `data[].depositBankName` | String | 입금 은행 이름 |
| `data[].withdrawalAccount` | String | 출금 계좌 번호 |
| `data[].amount` | Long | 이체 금액 |
| `data[].transferDay` | Integer | 이체일 (1~31) |
| `data[].nextTransferDate` | String | 다음 이체 예정일 (YYYY-MM-DD) |
| `data[].status` | String | 상태 (`ACTIVE`/`INACTIVE`) |

```json
{
  "success": true,
  "data": [
    {
      "autoTransferId": 1,
      "meetingName": "한강 나들이 모임",
      "depositAccount": "3333-01-5399731",
      "depositBankName": "SSAFY 은행",
      "withdrawalAccount": "123-444-555",
      "amount": 50000,
      "transferDay": 5,
      "nextTransferDate": "2024-05-05",
      "status": "ACTIVE"
    },
    {
      "autoTransferId": 2,
      "meetingName": null,
      "depositAccount": "9999-01-1234567",
      "depositBankName": "국민은행",
      "withdrawalAccount": "123-444-555",
      "amount": 100000,
      "transferDay": 15,
      "nextTransferDate": "2024-04-15",
      "status": "ACTIVE"
    }
  ],
  "message": null
}
```

---

### 2. 자동이체 설정

**설명:** 자동이체를 새로 설정합니다. 모임 계좌 또는 직접 입력 계좌 모두 가능합니다.
**인증 필요:** Y

**비즈니스 로직**
- **모임 선택 방식:** `meetingId`를 전달하면 해당 모임의 공용 계좌를 입금 계좌로 자동 설정합니다.
- **직접 입력 방식:** `meetingId` 없이 `depositBankCode`, `depositAccountNo`를 직접 입력합니다.
- 동일 입금 계좌에 대한 중복 설정을 확인합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/auto-transfers`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Authorization | `Bearer {accessToken}` | O |
| Content-Type | `application/json` | O |

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `meetingId` | Long | X | 모임 ID (모임 선택 시, 입금 계좌 자동 설정) |
| `depositBankCode` | String | X | 입금 은행 코드 (직접 입력 시 필수) |
| `depositAccountNo` | String | X | 입금 계좌 번호 (직접 입력 시 필수) |
| `amount` | Long | O | 이체 금액 |
| `transferDay` | Integer | O | 이체일 (1~31) |

> `meetingId`와 `depositBankCode`+`depositAccountNo`는 택 1입니다. 둘 다 없으면 에러가 발생합니다.

**모임 선택 방식 예시**

```json
{
  "meetingId": 1,
  "amount": 50000,
  "transferDay": 5
}
```

**직접 입력 방식 예시**

```json
{
  "depositBankCode": "004",
  "depositAccountNo": "9999-01-1234567",
  "amount": 100000,
  "transferDay": 15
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

### 3. 자동이체 취소

**설명:** 등록된 자동이체를 취소(비활성화)합니다.
**인증 필요:** Y

**비즈니스 로직**
- 해당 자동이체의 소유자인지 확인합니다.
- `auto_transfer` 레코드의 `status`를 `INACTIVE`로 변경합니다.

#### 요청 (Request)

- **Method:** `DELETE`
- **URI:** `/api/v1/auto-transfers/{autoTransferId}`

**Path Variables**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `autoTransferId` | Long | O | 취소할 자동이체 ID |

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

## 4. 비즈니스 로직 및 구현 상세
1. **정기 작업(Batch)**: 매일 특정 시간에 당일이 `transferDay`인 `ACTIVE` 상태의 자동 이체 건을 수집하여 이체 API 호출.
2. **테이블 설계**: `auto_transfer` 테이블이 `user_id`와 직접 관계를 맺으며, `meetingId`는 optional로 모임 자동이체와 직접 입력 자동이체를 구분.
3. **배치 효율성**: 배치 작업 시 한 번의 쿼리로 SSAFY 이체 API(`updateDemandDepositAccountTransfer`) 호출에 필요한 모든 필수값(`withdrawalAccountNo`, `depositAccountNo`, `transactionBalance`)을 확보함.

## 5. 예외 및 에러 처리
| 에러 코드 | HTTP 상태 | 메시지 | 발생 상황 |
| :--- | :--- | :--- | :--- |
| AUTO_001 | 404 | 자동 이체 설정을 찾을 수 없습니다. | 존재하지 않는 autoTransferId |
| AUTO_002 | 400 | 잘못된 이체 일자입니다. | 1~31 범위를 벗어남 |
| AUTO_003 | 400 | 중복된 설정이 존재합니다. | 이미 해당 계좌에 자동 이체 설정됨 |
| AUTO_004 | 400 | 입금 계좌 정보가 필요합니다. | meetingId, depositAccountNo 모두 미입력 |
