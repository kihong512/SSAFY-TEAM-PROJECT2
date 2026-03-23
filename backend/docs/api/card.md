# 카드(Card) API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 `{중괄호}` 항목을 실제 값으로 교체하여 작성하세요.

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/cards` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | GET | `/api/v1/cards` | 내 카드 목록 조회 | Y |
| 2 | POST | `/api/v1/cards` | 새 카드 등록 | Y |
| 3 | DELETE | `/api/v1/cards/{cardNo}` | 등록된 카드 삭제 | Y |
| 4 | POST | `/api/v1/cards/{cardNo}/payment` | 카드 결제 수행 | Y |
| 5 | POST | `/api/v1/cards/payments/{paymentUniqueNo}/cancel` | 카드 결제 취소 | Y |

---

## API 상세

---

### 1. 내 카드 목록 조회

**설명:** 사용자가 서비스에 등록한 카드 리스트를 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- `card` 테이블에서 현재 유저의 카드 정보를 가져오거나 금융망 API를 연동하여 동기화합니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/cards`

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List<Object> | 카드 리스트 |
| `data[].cardNo` | String | 카드 번호 |
| `data[].cardName` | String | 카드 이름 |
| `data[].issuerName` | String | 발급사 |
| `data[].expiryDate` | String | 만료일 (YYYY-MM) |

```json
{
  "success": true,
  "data": [
    {
      "cardNo": "9440-****-****-****",
      "cardName": "SSAFY 체크카드",
      "issuerName": "SSAFY 카드",
      "expiryDate": "2028-12"
    }
  ],
  "message": null
}
```

---

#### 연동 SSAFY API

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `/ssafy/api/v1/selectCardList` | 카드 목록 조회 |

---

### 2. 새 카드 등록

**설명:** 사용자의 실물 카드를 서비스에 등록합니다.
**인증 필요:** Y

**비즈니스 로직**
- 입력받은 카드 번호와 유효기간, CVC 등을 검증합니다.
- 금융망에 해당 카드가 존재하는지 확인 후 DB에 저장합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/cards`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `cardNo` | String | O | 카드 번호 |
| `cvc` | String | O | CVC 번호 |
| `withdrawalAccountNo` | String | O | 결제 대금 출금 계좌 |
| `cardName` | String | O | 카드 별칭 |

```json
{
  "cardNo": "9440-1234-5678-9012",
  "cvc": "123",
  "withdrawalAccountNo": "123-456-789",
  "cardName": "메인 카드"
}
```

---

#### 연동 SSAFY API

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `/ssafy/api/v1/createCard` | 카드 등록 처리 |

---

#### 응답 (Response)

**성공 응답** `201 Created`

```json
{
  "success": true,
  "data": null,
  "message": "카드가 성공적으로 등록되었습니다."
}
```

---

### 3. 등록된 카드 삭제

**설명:** 서비스에 등록된 카드 정보를 제거합니다.
**인증 필요:** Y

**비즈니스 로직**
- `card` 테이블에서 해당 레코드를 삭제하거나 `status`를 비활성 처리합니다.

#### 요청 (Request)

- **Method:** `DELETE`
- **URI:** `/api/v1/cards/{cardNo}`

**Path Variables**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `cardNo` | String | O | 삭제할 카드 번호 |

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `message` | String \| null | "삭제 성공" |

```json
{
  "success": true,
  "data": null,
  "message": "삭제 성공"
}
```

---

### 4. 카드 결제 수행

**설명:** 온/오프라인 가맹점에서 카드를 사용하여 결제합니다.
**인증 필요:** Y

**비즈니스 로직**
- 카드의 한도 및 유효 상태를 체크합니다.
- 모임 ID가 포함된 경우 해당 모임의 지출 내역으로 자동 기록될 수 있습니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/cards/{cardNo}/payment`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `amount` | Long | O | 결제 금액 |
| `merchantName` | String | O | 가맹점 이름 |
| `meetingId` | Long | X | 연동 모임 ID |

```json
{
  "amount": 25000,
  "merchantName": "교촌치킨",
  "meetingId": 1
}
```

---

#### 연동 SSAFY API

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `/ssafy/api/v1/createCardPayment` | 실제 카드 결제 승인 |

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": {
    "paymentUniqueNo": "PAY98765432"
  },
  "message": "결제가 성공적으로 처리되었습니다."
}
```

---
---

### 5. 카드 결제 취소

**설명:** 이전에 수행된 카드 결제 건을 취소합니다.
**인증 필요:** Y

**비즈니스 로직**
- 결제 고유 번호(`paymentUniqueNo`)를 통해 해당 결제 건을 확인합니다.
- 금융망 API를 통해 취소 처리를 수행하고, DB 내 해당 결제 상태를 `CANCELED`로 업데이트합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/cards/payments/{paymentUniqueNo}/cancel`

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "결제가 성공적으로 취소되었습니다."
}
```

#### 연동 SSAFY API

| Method | URI | 설명 |
|--------|-----|------|
| `POST` | `/ssafy/api/v1/cancelCardPayment` | 실제 카드 결제 취소 |
