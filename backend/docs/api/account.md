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
| 1 | GET | `/api/v1/accounts/{accountId}/transactions` | 특정 계좌 거래 내역 조회 | Y |
| 2 | POST | `/api/v1/accounts/{accountId}/verify/send` | 계좌 등록(1원 송금) | Y |
| 3 | POST | `/api/v1/accounts/{accountId}/verify/confirm` | 계좌 1원 송금 검증 | Y |
| 4 | POST | `/api/v1/accounts/{accountId}/transfer` | 계좌 이체 실행 | Y |

---

## API 상세

---

### 1. 계좌 거래 내역 조회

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

**Query Parameters**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `year` | String | O | 조회 연도 (예: `2024`) |
| `month` | String | O | 조회 월 (예: `04`) |
| `transactionType` | String | X | 거래 유형 (`1`: 입금, `2`: 출금, 미입력 시 전체 조회) |

**요청 예시**

```
GET /api/v1/accounts/1/transactions?year=2024&month=04&transactionType=2
```

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List<Object> | 거래 내역 리스트 |
| `data[].transactionDate` | String | 거래 날짜 (YYYY-MM-DD) |
| `data[].transactionTime` | String | 거래 시간 (HH:mm:ss) |
| `data[].transactionSummary` | String | 거래 제목 (적요) |
| `data[].transactionBalance` | Long | 거래 금액 (음수: 출금, 양수: 입금) |
| `data[].transactionAfterBalance` | Long | 거래 후 잔액 |

```json
{
  "success": true,
  "data": [
    {
      "transactionDate": "2024-04-09",
      "transactionTime": "12:35:00",
      "transactionSummary": "급여",
      "transactionBalance": 100000,
      "transactionAfterBalance": 600000
    }
  ],
  "message": null
}
```

---

### 2. 계좌 등록(1원 송금)

**설명:** 계좌 검증을 위해 1원을 송금하고 입금자명에 인증 코드를 포함합니다.
**인증 필요:** Y

**비즈니스 로직**
- SSAFY 금융망 API를 호출하여 해당 계좌로 1원을 이체합니다.
- 입금자명에 4자리 숫자의 인증 코드를 포함하여 발송합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/accounts/{accountId}/verify/send`

---

#### 연동 SSAFY API

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `https://finopenapi.ssafy.io/ssafy/api/v1/edu/accountAuth/openAccountAuth` | 계좌 등록(1원 송금) |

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

### 3. 계좌 1원 송금 검증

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
| `authCode` | String | O | 4자리 인증 코드 |
| `authText` | String | O | 인증 텍스트 |

```json
{
  "authCode": "1234",
  "authText": "SSAFY"
}
```

---

#### 연동 SSAFY API

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `https://finopenapi.ssafy.io/ssafy/api/v1/edu/accountAuth/checkAuthCode` | 계좌 1원 송금 검증 |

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

### 4. 계좌 이체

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
| `transactionBalance` | Long | O | 이체 금액 |
| `withdrawalAccountNo` | String | O | 출금 계좌 번호 |

```json
{
  "depositAccountNo": "1234213213",
  "transactionBalance": 10000,
  "withdrawalAccountNo": "232222222"
}
```

---

#### 연동 SSAFY API

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/updateDemandDepositAccountTransfer` | 계좌 이체 실행 |

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "이체가 완료되었습니다."
}
```

---
