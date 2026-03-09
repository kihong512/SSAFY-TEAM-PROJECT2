# 계좌(Account) API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 `{중괄호}` 항목을 실제 값으로 교체하여 작성하세요.

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/accounts` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | GET | `/api/v1/accounts` | 등록된 계좌 목록 조회 | Y |
| 2 | GET | `/api/v1/accounts/{accountId}/transactions` | 특정 계좌 거래 내역 조회 | Y |
| 3 | POST | `/api/v1/accounts/{accountId}/verify/send` | 1원 인증 메일 발송 | Y |
| 4 | POST | `/api/v1/accounts/{accountId}/verify/confirm` | 1원 인증 코드 확인 | Y |
| 5 | POST | `/api/v1/accounts/{accountId}/transfer` | 계좌 이체 실행 | Y |

---

## API 상세

---

### 1. 계좌 목록 조회

**설명:** 사용자가 등록한 모든 계좌의 정보를 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- 현재 로그인한 사용자의 ID를 기반으로 `account` 테이블에서 목록을 가져옵니다.
- 각 계좌의 현재 잔액과 인증 상태를 포함합니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/accounts`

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
| `data` | List<Object> | 계좌 리스트 |
| `data[].accountNo` | String | 계좌 번호 |
| `data[].bankName` | String | 은행 명 |
| `data[].accountBalance` | Long | 현재 잔액 |
| `data[].isVerified` | Boolean | 계좌 인증 여부 |

```json
{
  "success": true,
  "data": [
    {
      "accountNo": "123-456-789",
      "bankName": "SSAFY Bank",
      "accountBalance": 1000000,
      "isVerified": true
    }
  ],
  "message": null
}
```

---

### 2. 계좌 거래 내역 조회

**설명:** 특정 계좌의 입출금 내역을 상세 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- 해당 계좌가 요청한 사용자의 소유인지 검증합니다.
- 기간별 또는 타입별 필터링이 가능할 수 있습니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/accounts/{accountId}/transactions`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Authorization | `Bearer {accessToken}` | O |

**Path Variables**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `accountId` | Long | O | 조회할 계좌 ID |

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List<Object> | 거래 내역 리스트 |
| `data[].transactionDate` | String | 거래 일자 (YYYY-MM-DD) |
| `data[].transactionAmount` | Long | 거래 금액 |
| `data[].transactionMemo` | String | 적요 및 메모 |

```json
{
  "success": true,
  "data": [
    {
      "transactionDate": "2024-03-09",
      "transactionAmount": -50000,
      "transactionMemo": "스타벅스"
    }
  ],
  "message": null
}
```

---

### 3. 1원 인증 메일 발송

**설명:** 계좌 검증을 위해 1원을 송금하고 입금자명에 인증 코드를 포함합니다.
**인증 필요:** Y

**비즈니스 로직**
- SSAFY 금융망 API를 호출하여 해당 계좌로 1원을 이체합니다.
- 입금자명에 3자리 숫자의 인증 코드를 포함하여 발송합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/accounts/{accountId}/verify/send`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `accountNo` | String | O | 인증받을 계좌 번호 |

```json
{
  "accountNo": "123-456-789"
}
```

---

#### 연동 SSAFY API

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `/ssafy/api/v1/openDemandDepositAccount1WonVerification` | 1원 인증 메일 발송 |

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "인증 코드가 발송되었습니다."
}
```

---

### 4. 1원 인증 확인

**설명:** 입금된 1원의 입금자명에 포함된 인증 코드를 검증합니다.
**인증 필요:** Y

**비즈니스 로직**
- 사용자가 입력한 코드와 서버(금융망)에 기록된 코드를 대조합니다.
- 성공 시 `account` 테이블의 `is_verified` 상태를 `true`로 업데이트합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/accounts/{accountId}/verify/confirm`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `authCode` | String | O | 3자리 인증 코드 |

```json
{
  "authCode": "123"
}
```

---

#### 연동 SSAFY API

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `/ssafy/api/v1/checkDemandDepositAccount1WonVerification` | 1원 인증 코드 확인 |

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "계좌 인증에 성공했습니다."
}
```

---

### 5. 계좌 이체

**설명:** 내 계좌에서 지정된 타 계좌로 금액을 이체합니다.
**인증 필요:** Y

**비즈니스 로직**
- 출금 계좌의 잔액이 이체 금액보다 큰지 확인합니다.
- 실제 금융망 이체 API를 호출한 후 성공 시 로컬 DB의 잔액 정보를 갱신 처리 할 수 있습니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/accounts/{accountId}/transfer`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `depositAccountNo` | String | O | 입금 계좌 번호 |
| `amount` | Long | O | 이체 금액 |
| `memo` | String | X | 이체 메모 |

```json
{
  "depositAccountNo": "987-654-321",
  "amount": 10000,
  "memo": "모임 회비"
}
```

---

#### 연동 SSAFY API

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `/ssafy/api/v1/updateDemandDepositAccountTransfer` | 계좌 이체 실행 |

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": {
    "transactionUniqueNo": "TX12345678"
  },
  "message": "이체가 완료되었습니다."
}
```

---
