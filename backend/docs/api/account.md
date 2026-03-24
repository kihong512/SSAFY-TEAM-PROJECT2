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
| 5 | GET | `/api/v1/accounts/me` | 내 계좌 정보 조회 | Y |
| 6 | GET | `/api/v1/meetings/{meetingId}/account/transactions` | 모임 계좌 거래 내역 조회 | Y |
| 7 | GET | `/api/v1/meetings/{meetingId}/account/transactions/calendar` | 모임 계좌 달력 데이터 조회 | Y |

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
| `category` | String | X | 카테고리 필터 (카드 결제 연결 건의 카테고리명, 예: `카페`) |

**요청 예시**

```
GET /api/v1/accounts/1/transactions?year=2024&month=04&transactionType=2&category=카페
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
| `data[].transactionType` | String | 거래 유형 (`1`: 입금, `2`: 출금) |
| `data[].transactionSummary` | String | 거래 제목 (적요) |
| `data[].transactionBalance` | Long | 거래 금액 |
| `data[].transactionAfterBalance` | Long | 거래 후 잔액 |
| `data[].categoryName` | String | 카테고리 (카드 결제 연결 건인 경우, nullable) |

```json
{
  "success": true,
  "data": [
    {
      "transactionDate": "2024-04-09",
      "transactionTime": "12:35:00",
      "transactionType": "1",
      "transactionSummary": "급여",
      "transactionBalance": 100000,
      "transactionAfterBalance": 600000,
      "categoryName": null
    },
    {
      "transactionDate": "2024-04-08",
      "transactionTime": "18:20:00",
      "transactionType": "2",
      "transactionSummary": "카페 버블",
      "transactionBalance": 15000,
      "transactionAfterBalance": 500000,
      "categoryName": "카페"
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
| `depositBankCode` | String | O | 입금 은행 코드 |
| `depositAccountNo` | String | O | 입금 계좌 번호 |
| `transactionBalance` | Long | O | 이체 금액 |
| `withdrawalAccountNo` | String | O | 출금 계좌 번호 |

```json
{
  "depositBankCode": "001",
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

### 5. 내 계좌 정보 조회

**설명:** 현재 로그인한 사용자의 등록된 계좌 정보(은행, 계좌번호, 잔액)를 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- 사용자에게 연결된 `ACTIVE` 상태의 계좌 정보를 조회합니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/accounts/me`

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
| `data` | List&lt;Object&gt; | 계좌 리스트 |
| `data[].accountId` | Long | 계좌 ID |
| `data[].bankCode` | String | 은행 코드 |
| `data[].bankName` | String | 은행 이름 |
| `data[].accountNo` | String | 계좌 번호 |
| `data[].accountName` | String | 계좌 별칭 |
| `data[].accountBalance` | Long | 잔액 |

```json
{
  "success": true,
  "data": [
    {
      "accountId": 1,
      "bankCode": "001",
      "bankName": "한국은행",
      "accountNo": "123-456-789",
      "accountName": "급여 통장",
      "accountBalance": 1500000
    }
  ],
  "message": null
}
```

---

### 6. 모임 계좌 거래 내역 조회

**설명:** 특정 모임의 공용 계좌 거래 내역을 조회합니다. 카테고리, 입출금 유형으로 필터링 가능합니다.
**인증 필요:** Y

**비즈니스 로직**
- 해당 모임에 연결된 계좌의 거래 내역을 월별로 조회합니다.
- 카드 결제와 연결된 거래는 `categoryName`을 함께 반환합니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings/{meetingId}/account/transactions`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Authorization | `Bearer {accessToken}` | O |

**Path Variables**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `meetingId` | Long | O | 모임 ID |

**Query Parameters**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `year` | String | O | 조회 연도 (예: `2024`) |
| `month` | String | O | 조회 월 (예: `04`) |
| `transactionType` | String | X | 거래 유형 (`1`: 입금, `2`: 출금, 미입력 시 전체 조회) |
| `category` | String | X | 카테고리 필터 (예: `카페`, `음식점`) |

**요청 예시**

```
GET /api/v1/meetings/1/account/transactions?year=2024&month=04&transactionType=2&category=카페
```

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List&lt;Object&gt; | 거래 내역 리스트 |
| `data[].transactionDate` | String | 거래 날짜 (YYYY-MM-DD) |
| `data[].transactionTime` | String | 거래 시간 (HH:mm:ss) |
| `data[].transactionType` | String | 거래 유형 (`1`: 입금, `2`: 출금) |
| `data[].transactionSummary` | String | 거래 제목 (적요) |
| `data[].transactionBalance` | Long | 거래 금액 |
| `data[].transactionAfterBalance` | Long | 거래 후 잔액 |
| `data[].categoryName` | String | 카테고리 (카드 결제 연결 건인 경우, nullable) |
| `data[].merchantName` | String | 가맹점명 (카드 결제 연결 건인 경우, nullable) |

```json
{
  "success": true,
  "data": [
    {
      "transactionDate": "2024-04-20",
      "transactionTime": "14:30:00",
      "transactionType": "2",
      "transactionSummary": "카페 버블",
      "transactionBalance": 24500,
      "transactionAfterBalance": 260000,
      "categoryName": "카페",
      "merchantName": "카페 버블"
    },
    {
      "transactionDate": "2024-04-19",
      "transactionTime": "12:00:00",
      "transactionType": "1",
      "transactionSummary": "회비 입금",
      "transactionBalance": 50000,
      "transactionAfterBalance": 284500,
      "categoryName": null,
      "merchantName": null
    }
  ],
  "message": null
}
```

---

### 7. 모임 계좌 달력 데이터 조회

**설명:** 특정 월의 날짜별 입금/출금 합계를 조회합니다. 달력 UI에서 날짜별 색상 표시 및 금액 표시에 사용됩니다.
**인증 필요:** Y

**비즈니스 로직**
- 해당 모임 계좌의 월별 거래를 날짜별로 집계하여 반환합니다.
- 각 날짜에 입금 합계와 출금 합계를 분리하여 제공합니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings/{meetingId}/account/transactions/calendar`

**Path Variables**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `meetingId` | Long | O | 모임 ID |

**Query Parameters**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `year` | String | O | 조회 연도 (예: `2024`) |
| `month` | String | O | 조회 월 (예: `04`) |

**요청 예시**

```
GET /api/v1/meetings/1/account/transactions/calendar?year=2024&month=04
```

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List&lt;Object&gt; | 날짜별 거래 합계 리스트 |
| `data[].date` | String | 날짜 (YYYY-MM-DD) |
| `data[].depositAmount` | Long | 해당 날짜 입금 합계 |
| `data[].withdrawalAmount` | Long | 해당 날짜 출금 합계 |

```json
{
  "success": true,
  "data": [
    {
      "date": "2024-04-01",
      "depositAmount": 150000,
      "withdrawalAmount": 0
    },
    {
      "date": "2024-04-05",
      "depositAmount": 0,
      "withdrawalAmount": 45000
    },
    {
      "date": "2024-04-10",
      "depositAmount": 50000,
      "withdrawalAmount": 32000
    }
  ],
  "message": null
}
```

---
