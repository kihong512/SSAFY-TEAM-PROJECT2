# SSAFY 금융 API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 API를 설계할 때 SSAFY API를 먼저 호출해야합니다.
> 

# 1. 앱 관리자(개발자) API KEY 발급
## 1.1 앱 관리자(개발자) API KEY 발급
> OPEN API를 사용하기 전 API KEY를 발급 받는 API입니다.
> 발급받은 API 키를 통해 관리자(개발자)는 앱을 생성합니다.

### 요청 메세지 URL

| HTTP URL | HTTP Method |
|----------|------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/app/issuedApiKey | POST       |

### 요청 메시지 명세

| 변수명       | 설명     | TYPE | 길이 | 필수 | 비고 |
|-----------|--------|-----|-----|-----|-----|
| managerId | 관리자 ID | String | 30 | Y | 이메일 형식 |

### 요청 메세지 형태
```text
{
    "managerId": "ssafy@ssafy.co.kr"
}
```
### 응답 메시지 명세

| 변수명            | 설명    | TYPE | 길이 | 필수 | 비고     |
|----------------|-------|-----|----|-----|--------|
| managerId      | 관리자 ID | String | 30 | Y | 이메일 형식 |
| apiKey         | API 키 | String | 40 | Y | UUID   |
| creationDate   | 생성일   | String | 8  | Y | 계정 생성일 |
| expirationDate | 만료일   | String | 8  | Y | 계정 만료일 |

### 응답 메세지 형태
```text
{
    "managerId": "ssafy@ssafy.co.kr",
    "apiKey": "84711cec18cf4d52b2dbfbf03f20f17b",
    "creationDate": "20240415",
    "expirationDate": "20250415"
}
```

### 요청 메세지 URL

| 코드    | 설명                                            |
|-------|-----------------------------------------------|
| E3000 | 이미 존재하는 관리자 ID입니다.                            |
| E3002 | 관리자 ID가 유효하지 않습니다.                            |
| A1080 | 등록되지 않은 관리자 이메일입니다.                           |
| Q1000 | 그 이외의 에러 메세지                                  |
| Q1001 | 요청 본문의 형식이 잘못됐습니다. JSON 형식 또는 데이터 타입을 확인해주세요. |


# 2. 사용자 로그인

---

### 2.1 사용자 계정 생성

**설명**

앱을 이용하기 위한 사용자 회원가입 API입니다. 회원가입을 통해 사용자 계정을 생성합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/member | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| apiKey | API 키 | String | 10 | Y | 앱 관리자가 SSAFY 개발 센터에서 발급 받은 API KEY |
| userId | 사용자 ID | String | 40 | Y | 이메일 형식 |

### 요청 메시지 형태
```json
{
    "apiKey": "8644e48ee75740469ef8b5214499e5f7",
    "userId": "test@ssafy.co.kr"
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| userId | 사용자 ID | String | 40 | Y | |
| username | 이름 | String | 10 | Y | 이메일 주소의 사용자명(@ 앞)에 해당 |
| institutionCode | 기관코드 | String | 40 | Y | '00100'로 고정 |
| userKey | 사용자 키 | String | 60 | Y | 랜덤 UUID |
| created | 생성일 | String | 10 | Y | |
| modified | 수정일 | String | 10 | Y | |

### 응답 메시지 형태
```json
{
    "userId": "test@ssafy.co.kr",
    "userName": "test",
    "institutionCode": "00100",
    "userKey": "cf1d49ba-663b-495d-9227-fc2643aa7c5e",
    "created": "2024-03-04T12:41:30.921299+09:00",
    "modified": "2024-03-04T12:41:30.921295+09:00"
}
```

### 에러코드 목록

| 코드 | 설명 | 비고 |
|------|------|------|
| E4001 | 빈 데이터이거나 형식에 맞지 않는 데이터입니다. | |
| E4002 | 이미 존재하는 ID입니다. | |
| E4004 | 존재하지 않는 API KEY입니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |

---

### 2.2 사용자 계정 조회

**설명**

앱에 등록된 사용자의 정보를 조회합니다. 입력 파라미터(userId)와 정확히 일치하는 결과만 조회합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/member/search | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| userId | 사용자 ID | String | 40 | Y | 이메일 형식 |
| apiKey | API 키 | String | 10 | Y | 앱 관리자가 SSAFY 개발 센터에서 발급 받은 API KEY |

### 요청 메시지 형태
```json
{
    "userId": "test@ssafy.co.kr",
    "apiKey": "8644e48ee75740469ef8b5214499e5f7"
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| userId | 사용자 ID | String | 40 | Y | |
| username | 이름 | String | 10 | Y | 이메일 주소의 사용자명(@ 앞)에 해당 |
| institutionCode | 기관코드 | String | 40 | Y | '00100'로 고정 |
| userKey | 사용자 키 | String | 60 | Y | |
| created | 생성일 | String | 10 | Y | |
| modified | 수정일 | String | 10 | Y | |

### 응답 메시지 형태
```json
{
    "userId": "test@ssafy.co.kr",
    "userName": "test",
    "institutionCode": "00100",
    "userKey": "cf1d49ba-663b-495d-9227-fc2643aa7c5e",
    "created": "2024-03-04T12:41:30.921299+09:00",
    "modified": "2024-03-04T12:41:30.921295+09:00"
}
```

### 에러코드 목록

| 코드 | 설명 | 비고 |
|------|------|------|
| E4001 | 빈 데이터이거나 형식에 맞지 않는 데이터입니다. | |
| E4002 | 이미 존재하는 ID입니다. | |
| E4003 | 존재하지 않는 ID입니다. | |
| E4004 | 존재하지 않는 API KEY입니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |

---

# 3. 공통

---

## 3.1 공통 HEADER API

**설명**

API 요청/응답 시 BODY에 공통으로 사용하는 데이터입니다. BODY 안에 `Header` 키로 들어가며, 공통부를 포함하여 API들의 요청·응답값을 전송합니다.

> 기관거래고유번호: 새로운 번호로 임의 채번 (YYYYMMDD + HHMMSS + 일련번호 6자리) 또는 20자리 난수. API 요청 시 사용자가 항상 새로운 번호로 임의 채번해야 함.

### 요청 메시지 명세 (공통 Header)

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| apiName | API 이름 | String | 30 | Y | 호출 API URI의 마지막 path 명 |
| transmissionDate | 전송일자 | String | 8 | Y | API 전송일자 (YYYYMMDD) |
| transmissionTime | 전송시각 | String | 6 | Y | API 전송시각 (HHMMSS), 요청시간 기준 ±5분 |
| institutionCode | 기관코드 | String | 5 | Y | '00100'로 고정 |
| fintechAppNo | 핀테크 앱 일련번호 | String | 3 | Y | '001'로 고정 |
| apiServiceCode | API 서비스코드 | String | 30 | Y | API 이름 필드와 동일 |
| institutionTransactionUniqueNo | 기관거래고유번호 | String | 20 | Y | 기관별 API 서비스 호출 단위의 고유 코드 |
| apiKey | API KEY | String | 40 | Y | 앱 관리자(개발자)가 발급받은 API KEY |
| userKey | USER KEY | String | 40 | Y | 앱 사용자가 회원가입할 때 발급받은 USER KEY |

### 에러코드 목록

| 코드 | 설명 |
|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. |
| H1001 | API 이름이 유효하지 않습니다. |
| H1002 | 전송일자 형식이 유효하지 않습니다. |
| H1003 | 전송시각 형식이 유효하지 않습니다. |
| H1004 | 기관코드가 유효하지 않습니다. |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. |
| H1006 | API 서비스코드가 유효하지 않습니다. |
| H1010 | 기관거래고유번호가 유효하지 않습니다. |
| H1007 | 기관거래고유번호가 중복된 값입니다. |
| H1008 | API_KEY가 유효하지 않습니다. |
| H1009 | USER_KEY가 유효하지 않습니다. |

---

### 3.2 은행코드 조회

**설명**

수시입출금, 예금, 적금, 대출 상품 등록 시 필요한 은행코드를 조회하는 API입니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/bank/inquireBankCodes | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | userKey 제외 |

### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireBankCodes",
        "transmissionDate": "20240401",
        "transmissionTime": "135500",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireBankCodes",
        "institutionTransactionUniqueNo": "20240215121212123557",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29"
    }
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 은행코드 리스트 | List | | Y | |
| bankCode | 은행코드 | String | 3 | Y | |
| bankName | 은행코드명 | String | 3 | Y | |

### 에러코드 목록

| 코드 | 설명 |
|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. |
| H1001 ~ H1010 | (공통 Header 에러코드와 동일) |
| Q1000 | 그 이외에 에러 메시지 |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. |

---

### 3.3 통화코드 조회

**설명**

환율, 환전, 외화 수시입출금 상품 등록 시 필요한 통화 코드를 조회하는 API입니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/bank/inquireBankCurrency | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | userKey 제외 |

### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireBankCurrency",
        "transmissionDate": "20240724",
        "transmissionTime": "154635",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireBankCurrency",
        "institutionTransactionUniqueNo": "20240724154635412480",
        "apiKey": "e8fb2ac291804bc98834ff7bcef7e340"
    }
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 통화코드 리스트 | List | | Y | |
| currency | 통화코드 | String | 3 | Y | |
| currencyName | 통화명 | String | 20 | Y | |

---

# 4 수시입출금

---

## 4.1 상품 등록

**설명**

은행별 수시입출금 상품을 등록합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/createDemandDeposit | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | userKey 제외 |
| bankCode | 은행코드 | String | 3 | Y | |
| accountName | 상품명 | String | 20 | Y | |
| accountDescription | 상품설명 | String | 255 | N | |

### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "createDemandDeposit",
        "transmissionDate": "20240401",
        "transmissionTime": "095500",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "createDemandDeposit",
        "institutionTransactionUniqueNo": "20240215121212123560",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29"
    },
    "bankCode": "001",
    "accountName": "한국은행 수시입출금 상품명",
    "accountDescription": "한국은행 수시입출금 상품설명"
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 등록된 상품 정보 | List | | Y | |
| accountTypeUniqueNo | 상품 고유번호 | String | 20 | Y | |
| bankCode | 은행코드 | String | 3 | Y | |
| bankName | 은행명 | String | 20 | Y | |
| accountTypeCode | 상품구분코드 | String | 3 | Y | 1: 수시입출금 |
| accountTypeName | 상품구분명 | String | 20 | Y | |
| accountName | 상품명 | String | 20 | Y | |
| accountDescription | 상품설명 | String | 255 | N | |
| accountType | 통화 | String | 255 | Y | DOMESTIC |

### 에러코드 목록

| 코드 | 설명 |
|------|------|
| H1000~H1010 | (공통 Header 에러코드) |
| Q1000 | 그 이외에 에러 메시지 |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. |

---

## 4.2 상품 조회

**설명**

은행별 계좌 상품을 조회합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/inquireDemandDepositList | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | userKey 제외 |

### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireDemandDepositList",
        "transmissionDate": "20240401",
        "transmissionTime": "100100",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireDemandDepositList",
        "institutionTransactionUniqueNo": "20240215121212123561",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29"
    }
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 은행별 상품 리스트 | List | | Y | |
| accountTypeUniqueNo | 상품 고유번호 | String | 20 | Y | |
| bankCode | 은행코드 | String | 3 | Y | |
| bankName | 은행명 | String | 20 | Y | |
| accountTypeCode | 상품구분코드 | String | 3 | Y | 1: 수시입출금, 2: 정기예금, 3: 정기적금, 4: 대출 |
| accountTypeName | 상품구분명 | String | 20 | Y | |
| accountName | 상품명 | String | 20 | Y | |
| accountDescription | 상품설명 | String | 255 | N | |
| accountType | 통화 | String | 255 | Y | DOMESTIC / FOREIGN |

---

## 4.3 계좌 생성

**설명**

계좌를 생성합니다. 상품을 조회한 사용자는 상품 고유번호를 통해 계좌를 생성할 수 있습니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/createDemandDepositAccount | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| accountTypeUniqueNo | 상품 고유번호 | String | 20 | Y | |

### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "createDemandDepositAccount",
        "transmissionDate": "20240401",
        "transmissionTime": "100500",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "createDemandDepositAccount",
        "institutionTransactionUniqueNo": "20240215121212123562",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29",
        "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
    },
    "accountTypeUniqueNo": "001-1-6a2b34d5e67f48"
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 생성된 계좌 정보 | List | | Y | |
| bankCode | 은행코드 | String | 3 | Y | |
| bankName | 은행명 | String | 20 | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
| accountName | 상품명 | String | 20 | Y | |
| currency | 통화코드 | String | 8 | Y | |

---

## 4.4 계좌 목록 조회

**설명**

사용자의 계좌 목록 전체를 조회합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/inquireDemandDepositAccountList | POST |

### 요청 메시지 명세

(요청 body에 Header만 포함, 별도 파라미터 없음)

### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireDemandDepositAccountList",
        "transmissionDate": "20240401",
        "transmissionTime": "101000",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireDemandDepositAccountList",
        "institutionTransactionUniqueNo": "20240215121212123473",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29",
        "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
    }
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 계좌목록 | List | | N | 생성된 계좌가 없는 경우 응답 JSON에 존재하지 않음 |
| bankCode | 은행코드 | String | 3 | Y | |
| bankName | 은행명 | String | 20 | Y | |
| username | 예금주명 | String | 50 | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
| accountName | 상품명 | String | 20 | Y | |
| accountTypeCode | 상품구분코드 | String | 3 | Y | 1: 수시입출금, 2: 정기예금, 3: 정기적금, 4: 대출 |
| accountTypeName | 상품종류명 | String | 20 | Y | |
| accountCreatedDate | 계좌생성일 | String | 8 | Y | |
| accountExpiryDate | 계좌만료일 | String | 8 | Y | |
| dailyTransferLimit | 일 이체한도 | Long | | Y | |
| oneTimeTransferLimit | 1회 이체한도 | Long | | Y | |
| accountBalance | 계좌잔액 | Long | | Y | |
| lastTransactionDate | 최근거래일 | String | 8 | Y | |
| currency | 통화코드 | String | 8 | Y | |

---

## 4.5 계좌 조회 (단건)

**설명**

특정 계좌에 대한 정보를 조회합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/inquireDemandDepositAccount | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |

### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireDemandDepositAccount",
        "transmissionDate": "20240401",
        "transmissionTime": "101500",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireDemandDepositAccount",
        "institutionTransactionUniqueNo": "20240215121212123455",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29",
        "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
    },
    "accountNo": "0016174648358792"
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 계좌정보 | List | | N | |
| bankCode | 은행코드 | String | 3 | Y | |
| bankName | 은행명 | String | 20 | Y | |
| username | 예금주명 | String | 50 | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
| accountName | 상품명 | String | 20 | Y | |
| accountTypeCode | 상품구분코드 | String | 3 | Y | |
| accountTypeName | 상품종류명 | String | 20 | Y | |
| accountCreatedDate | 계좌생성일 | String | 8 | Y | |
| accountExpiryDate | 계좌만료일 | String | 8 | Y | |
| dailyTransferLimit | 일 이체한도 | Long | | Y | |
| oneTimeTransferLimit | 1회 이체한도 | Long | | Y | |
| accountBalance | 계좌잔액 | Long | | Y | |
| lastTransactionDate | 최근거래일 | String | 8 | Y | |
| currency | 통화코드 | String | 8 | Y | |

---

## 4.6 예금주 조회

**설명**

계좌에 대한 예금주명을 조회합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/inquireDemandDepositAccountHolderName | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| accountNo | 계좌번호 | String | 16 | Y | 외화 계좌 가능 |

### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireDemandDepositAccountHolderName",
        "transmissionDate": "20240401",
        "transmissionTime": "102000",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireDemandDepositAccountHolderName",
        "institutionTransactionUniqueNo": "20240215121212123451",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29",
        "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
    },
    "accountNo": "0016174648358792"
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 계좌정보 | List | | N | |
| bankCode | 은행코드 | String | 3 | Y | |
| bankName | 은행명 | String | 20 | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
| userName | 예금주명 | String | 50 | Y | |
| currency | 통화코드 | String | 8 | Y | |

---

## 4.7 계좌 잔액 조회

**설명**

특정 계좌의 잔액을 조회합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/inquireDemandDepositAccountBalance | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 계좌잔액 정보 | | | Y | |
| bankCode | 은행코드 | String | 3 | Y | |
| bankName | 은행명 | String | 20 | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
| accountBalance | 계좌잔액 | Long | | Y | |
| accountCreatedDate | 계좌생성일 | String | 8 | Y | |
| accountExpiryDate | 계좌만료일 | String | 8 | Y | |
| currency | 통화코드 | String | 8 | Y | |

---

## 4.8 계좌 출금

**설명**

이용기관이 사용자의 계좌로부터 대금을 출금합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/updateDemandDepositAccountWithdrawal | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
| transactionBalance | 출금금액 | Long | | Y | |
| transactionSummary | 출금계좌요약 | String | 255 | N | |

### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "updateDemandDepositAccountWithdrawal",
        "transmissionDate": "20240401",
        "transmissionTime": "102500",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "updateDemandDepositAccountWithdrawal",
        "institutionTransactionUniqueNo": "20240215121212123456",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29",
        "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
    },
    "accountNo": "0016174648358792",
    "transactionBalance": "100000",
    "transactionSummary": "(수시입출금) : 출금"
}
```

### 응답 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 거래 정보 | List | | Y | |
| transactionUniqueNo | 거래고유번호 | Long | | Y | |
| transactionDate | 거래일자 | String | 8 | Y | |

---

## 4.9 계좌 입금

**설명**

이용기관이 사용자의 계좌로부터 대금을 입금합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/updateDemandDepositAccountDeposit | POST |

### 요청 메시지 명세

| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
| transactionBalance | 입금금액 | Long | | Y | |
| transactionSummary | 입금계좌요약 | String | 255 | N | |

### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "updateDemandDepositAccountDeposit",
        "transmissionDate": "20240401",
        "transmissionTime": "102500",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "updateDemandDepositAccountDeposit",
        "institutionTransactionUniqueNo": "20240215121212123463",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29",
        "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
    },
    "accountNo": "0016174648358792",
    "transactionBalance": "100000000",
    "transactionSummary": "(수시입출금) : 입금"
}
```

### 응답 메시지 명세

| 변수명                | 설명    | TYPE   | 길이 | 필수 | 비고 |
|--------------------|-------|--------|----|------|------|
| Header             | 공통    |        |    | Y | |
| REC                | 거래 정보 | List   |    | Y |
| transactionUniqueNo | 거래고유번호 | Long   |    | Y |
| transactionDate    | 거래일자  | String | 8  | Y |

### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "updateDemandDepositAccountDeposit",
        "transmissionDate": "20240401",
        "transmissionTime": "102500",
        "institutionCode": "00100",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29",
        "apiServiceCode": "updateDemandDepositAccountDeposit",
        "institutionTransactionUniqueNo": "20240215121212123463"
    },
    "REC": {
        "transactionUniqueNo": "59",
        "transactionDate": "20240401"
    }
}
```

### 에러코드 목록

| 코드    | 설명                                             |
|-------|------------------------------------------------|
| H1000 | HEADER 정보가 유효하지 않습니다.                          |
| H1001 | API 이름이 유효하지 않습니다.                             |
| H1002 | 전송일자 형식이 유효하지 않습니다.                            |
| H1003 | 전송시각 형식이 유효하지 않습니다.                            |
| H1004 | 가관코드가 유효하지 않습니다.                               |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다.                         |
| H1006 | API 서비스코드가 유효하지 않습니다.                          |
| H1010 | 기관거래고유번호가 유효하지 않습니다.                           |
| H1007 | 기관거래고유번호가 중복된 값입니다.                            |
| H1008 | API_KEY가 유효하지 않습니다.                            |
| H1009 | USER_KEY가 유효하지 않습니다.                           |
| A1003 | 계좌번호가 유효하지 않습니다.                               |
| A1011 | 거래금액이 유효하지 않습니다.                               |
| A1018 | 거래요약내용 길이가 초과되었습니다.                            |
| A5004 | 원화 계좌만 가능합니다.                                  |
| Q1000 | 그 이외에 에러 메시지                                   |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. |

## 4.10 계좌 이체

**설명**

한 계좌로부터 다른 계좌로 대금을 이체합니다.

### 요청 메시지 URL

| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/updateDemandDepositAccountTransfer | POST |

### 요청 메시지 명세

| 변수명                          | 설명            | TYPE | 길이  | 필수 | 비고 |
|------------------------------|---------------|------|-----|------|----|
| Header                       | 공통            | |     | Y |    |
| depositAccountNo             | 입금계좌번호        | String | 16  | Y | 원화, 외화 계좌 가능 |
| transactionBalance           | 입금금액          | Long |     | Y | 출금할 금액 입력 |
| withdrawalAccountno          | 출금계좌번호        | String | 16  | N | 원화 계좌만 가능 |
| depositTransactionSummary    | 거래 요약내용(입금계좌) | String | 255 | N | |
| withdrawalTransactionSummary | 거래 요약내용(출금계좌) | String | 255 | N | |

### 요청 메시지 형태
```json
{
  "Header": {
    "apiName": "updateDemandDepositAccountTransfer",
    "transmissionDate": "20240401",
    "transmissionTime": "103500",
    "institutionCode": "00100",
    "fintechAppNo": "001",
    "apiServiceCode": "updateDemandDepositAccountTransfer",
    "institutionTransactionUniqueNo": "20240215121212123453",
    "apiKey": "6a028e66ddbf42a6b783d78963163e29",
    "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
  },
  "depositAccountNo": "0204667768182760",
  "depositTransactionSummary": "(수시입출금) : 입금(이체)",
  "transactionBalance": "10000000",
  "withdrawalAccountNo": "0016174648358792",
  "withdrawalTransactionSummary": "(수시입출금) : 출금(이체)"
}
```

### 응답 메시지 명세

| 변수명                  | 설명      | TYPE   | 길이 | 필수 | 비고             |
|----------------------|---------|--------|----|------|----------------|
| Header               | 공통      |        |    | Y |                |
| REC                  | 거래 목록   | List   |    | Y |
| transactionUniqueNo  | 거래고유번호  | Long   |    | Y |
| accountNo            | 계좌번호    | String | 8  | Y |
| transactionDate      | 거래일자    | String | 8  | Y | YYYYMMDD       |
| transactionType      | 거래유형    | String | 1  | Y | 1,2,...        |
| transactionTypeName  | 거래유형명   | String | 8  | Y | 입금이체, 출금이체 ... |
| transactionAccountNo | 거래 계좌번호 | String | 16 | Y | 이체 거래에 대한 계좌번호 |

### 응답 메시지 형태
```json
{
  "Header": {
    "responseCode": "H0000",
    "responseMessage": "정상처리 되었습니다.",
    "apiName": "updateDemandDepositAccountTransfer",
    "transmissionDate": "20240401",
    "transmissionTime": "103500",
    "institutionCode": "00100",
    "apiKey": "6a028e66ddbf42a6b783d78963163e29",
    "apiServiceCode": "updateDemandDepositAccountTransfer",
    "institutionTransactionUniqueNo": "20240215121212123453"
  },
  "REC": [
    {
      "transactionUniqueNo": "61",
      "accountNo": "0016174648358792",
      "transactionDate": "20240401",
      "transactionType": "2",
      "transactionTypeName": "출금(이체)",
      "transactionAccountNo": "0204667768182760"
    },
    {
      "transactionUniqueNo": "62",
      "accountNo": "0204667768182760",
      "transactionDate": "20240401",
      "transactionType": "1",
      "transactionTypeName": "입금(이체)",
      "transactionAccountNo": "0016174648358792"
    }
  ]
}
```

### 에러코드 목록

| 코드    | 설명                                              | 비고                  |
|-------|-------------------------------------------------|---------------------|
| H1000 | HEADER 정보가 유효하지 않습니다.                           |
| H1001 | API 이름이 유효하지 않습니다.                              |
| H1002 | 전송일자 형식이 유효하지 않습니다.                             |
| H1003 | 전송시각 형식이 유효하지 않습니다.                             |
| H1004 | 가관코드가 유효하지 않습니다.                                |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다.                          |
| H1006 | API 서비스코드가 유효하지 않습니다.                           |
| H1007 | 기관거래고유번호가 중복된 값입니다.                             |
| H1008 | API_KEY가 유효하지 않습니다.                             |
| H1009 | USER_KEY가 유효하지 않습니다.                            |
| H1010 | 기관거래고유번호가 유효하지 않습니다.                            |
| A1003 | 계좌번호가 유효하지 않습니다.                                |
| A1011 | 거래금액이 유효하지 않습니다.                                |
| A1014 | 계좌 잔액이 부족하여 거래가 실패했습니다.                         | 출금 시 계좌의 잔액이 부족하여 발생 |
| A1016 | 이체 가능 한도 초과(1회)                                 | 1회 이체 가능한 금액을 초과    |
| A1017 | 이체 가능 한도 초과(1일)                                 | 1일 이체 가능한 금액을 초과    |
| A1018 | 거래요약내용 길이가 초과되었습니다.                             |
| A5004 | 원화 계좌만 가능합니다.                                   |
| Q1000 | 그 이외에 에러 메시지                                    |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. |

## 4.11 계좌 거래 내역 조회

**설명**

계좌 거래 내역 목록을 조회합니다.

### 요청 메시지 URL

| HTTP URL                                                                                  | HTTP Method |
|-------------------------------------------------------------------------------------------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/inquireTransactionHistoryList  | POST |

### 요청 메시지 명세

| 변수명             | 설명    | TYPE   | 길이 | 필수 | 비고                            |
|-----------------|-------|--------|----|----|-------------------------------|
| Header          | 공통    |        |    | Y  |                               |
| accountNo       | 계좌번호  | String | 16 | Y  |                               |
| startDate       | 조회시작일자 | String | 8  | Y  | YYYYMMDD                      |
| endDate         | 조회종료일자 | String | 8  | Y  | YYYYMMDD                      |
| transactionType | 거래구분  | String | 1  | Y  | M : 입금 D : 출금 A : 전체          |
| orderByType     | 정렬순서  | String | 4  | N  | 거래고유번호 기준 ASC:오름차순, DESC:내림차순 |

### 요청 메시지 형태
```json
{
  "Header": {
    "apiName": "inquireTransactionHistoryList",
    "transmissionDate": "20240401",
    "transmissionTime": "105000",
    "institutionCode": "00100",
    "fintechAppNo": "001",
    "apiServiceCode": "inquireTransactionHistoryList",
    "institutionTransactionUniqueNo": "20240215121212123459",
    "apiKey": "6a028e66ddbf42a6b783d78963163e29",
    "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
  },
  "accountNo": "0016174648358792",
  "startDate": "20240101",
  "endDate": "20241231",
  "transactionType": "A",
  "orderByType": "ASC"
}
```

### 응답 메시지 명세

| 변수명                     | 설명     | TYPE   | 길이  | 필수 | 비고                     |
|-------------------------|--------|--------|-----|----|------------------------|
| Header                  | 공통     |        |     | Y  |                        |
| REC                     | 거래 목록  | List   |     | N  |
| totalCount              | 조회총건수  | String |     | N  |
| list                    | 거래목록   | List   |     | N  |
| transactionUniqueNo     | 거래고유번호 | Long   |     | Y  |                        |
| transactionDate         | 거래일자   | String | 8   | Y  |                        |
| transactionTime         | 거래시각   | String | 6   | Y  | 
| transactionType         | 입금출금구분 | String | 1   | Y  | 1,2                    |
| transactionTypeName     | 입금출금구분명 | String | 10  | Y  | 입금, 출금, 입금(이체), 출금(이체) |
| transactionAccountNo    | 거래계좌번호 | String | 16  | N  |
| transactionBalance      | 거래금액   | Long   |     | Y  |
| transactionAfterBalance | 거래후잔액  | Long   |     | Y  |
| transactionSummary      | 거래 요약내용 | String | 255 | N  |
| transactionMemo         | 거래 메모  | String | 255 | N  |

### 응답 메시지 형태
```json
{
  "Header": {
    "responseCode": "H0000",
    "responseMessage": "정상처리 되었습니다.",
    "apiName": "inquireTransactionHistoryList",
    "transmissionDate": "20240401",
    "transmissionTime": "105000",
    "institutionCode": "00100",
    "apiKey": "6a028e66ddbf42a6b783d78963163e29",
    "apiServiceCode": "inquireTransactionHistoryList",
    "institutionTransactionUniqueNo": "20240215121212123459"
  },
  "REC": {
    "totalCount": "3",
    "list": [
      {
        "transactionUniqueNo": "59",
        "transactionDate": "20240401",
        "transactionTime": "102447",
        "transactionType": "1",
        "transactionTypeName": "입금",
        "transactionAccountNo": "",
        "transactionBalance": "100000000",
        "transactionAfterBalance": "100000000",
        "transactionSummary": "(수시입출금) : 입금",
        "transactionMemo": ""
      },
      {
        "transactionUniqueNo": "60",
        "transactionDate": "20240401",
        "transactionTime": "102452",
        "transactionType": "2",
        "transactionTypeName": "출금",
        "transactionAccountNo": "",
        "transactionBalance": "100000",
        "transactionAfterBalance": "99900000",
        "transactionSummary": "(수시입출금) : 출금",
        "transactionMemo": ""
      },
      {
        "transactionUniqueNo": "61",
        "transactionDate": "20240401",
        "transactionTime": "103229",
        "transactionType": "2",
        "transactionTypeName": "출금(이체)",
        "transactionAccountNo": "0204667768182760",
        "transactionBalance": "10000000",
        "transactionAfterBalance": "89900000",
        "transactionSummary": "(수시입출금) : 출금(이체)",
        "transactionMemo": ""
      }
    ]
  }
}
```

### 에러코드 목록

| 코드    | 설명                                             | 비고                  |
|-------|------------------------------------------------|---------------------|
| H1000 | HEADER 정보가 유효하지 않습니다.                          |
| H1001 | API 이름이 유효하지 않습니다.                             |
| H1002 | 전송일자 형식이 유효하지 않습니다.                            |
| H1003 | 전송시각 형식이 유효하지 않습니다.                            |
| H1004 | 가관코드가 유효하지 않습니다.                               |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다.                         |
| H1006 | API 서비스코드가 유효하지 않습니다.                          |
| H1007 | 기관거래고유번호가 중복된 값입니다.                            |
| H1008 | API_KEY가 유효하지 않습니다.                            |
| H1009 | USER_KEY가 유효하지 않습니다.                           |
| H1010 | 기관거래고유번호가 유효하지 않습니다.                           |
| A1003 | 계좌번호가 유효하지 않습니다.                               |
| A1004 | 조회 시작일자가 유효하지 않습니다.                            |
| A1005 | 조회 종료일자가 유효하지 않습니다.                            |
| A1006 | 거래 구분이 유효하지 않습니다.                              |
| A1007 | 정렬 순서가 유효하지 않습니다.                              |
| A5004 | 원화 계좌만 가능합니다.                                  |
| Q1000 | 그 이외에 에러 메시지                                   |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. |

## 4.12 계좌 거래 내역 조회 (단건)

**설명**

계좌 거래 내역 (단건)을 조회합니다.

### 요청 메시지 URL

| HTTP URL                                                                                  | HTTP Method |
|-------------------------------------------------------------------------------------------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/inquireTransactionHistory | POST |

### 요청 메시지 명세

| 변수명                 | 설명     | TYPE  | 길이 | 필수 | 비고                            |
|---------------------|--------|-------|---|----|-------------------------------|
| Header              | 공통     |       |   | Y  |                               |
| accountNo           | 계좌번호   | String | 16 | Y  |                               |
| transactionUniqueNo | 거래고유번호 | Long  |   | Y  |                       |

### 요청 메시지 형태
```json
{
  "Header": {
    "apiName": "inquireTransactionHistory",
    "transmissionDate": "20240401",
    "transmissionTime": "105500",
    "institutionCode": "00100",
    "fintechAppNo": "001",
    "apiServiceCode": "inquireTransactionHistory",
    "institutionTransactionUniqueNo": "20240215121212123452",
    "apiKey": "6a028e66ddbf42a6b783d78963163e29",
    "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
  },
  "accountNo": "0016174648358792",
  "transactionUniqueNo": "61"
}
```

### 응답 메시지 명세

| 변수명                     | 설명     | TYPE   | 길이  | 필수 | 비고                     |
|-------------------------|--------|--------|-----|----|------------------------|
| Header                  | 공통     |        |     | Y  |                        |
| REC                     | 거래 목록  | List   |     | N  |
| transactionUniqueNo     | 거래고유번호 | Long   |     | Y  |                        |
| transactionDate         | 거래일자   | String | 8   | Y  |                        |
| transactionTime         | 거래시각   | String | 6   | Y  |
| transactionType         | 입금출금구분 | String | 1   | Y  | 1,2                    |
| transactionTypeName     | 입금출금구분명 | String | 10  | Y  | 입금, 출금, 입금(이체), 출금(이체) |
| transactionAccountNo    | 거래계좌번호 | String | 16  | N  |
| transactionBalance      | 거래금액   | Long   |     | Y  |
| transactionAfterBalance | 거래후잔액  | Long   |     | Y  |
| transactionSummary      | 거래 요약내용 | String | 255 | N  |
| transactionMemo         | 거래 메모  | String | 255 | N  |

### 응답 메시지 형태
```json
{
  "Header": {
    "responseCode": "H0000",
    "responseMessage": "정상처리 되었습니다.",
    "apiName": "inquireTransactionHistory",
    "transmissionDate": "20240401",
    "transmissionTime": "105500",
    "institutionCode": "00100",
    "apiKey": "6a028e66ddbf42a6b783d78963163e29",
    "apiServiceCode": "inquireTransactionHistory",
    "institutionTransactionUniqueNo": "20240215121212123452"
  },
  "REC": {
    "transactionUniqueNo": "61",
    "transactionDate": "20240401",
    "transactionTime": "103229",
    "transactionType": "2",
    "transactionTypeName": "출금(이체)",
    "transactionAccountNo": "0204667768182760",
    "transactionBalance": "10000000",
    "transactionAfterBalance": "89900000",
    "transactionSummary": "(수시입출금) : 출금(이체)",
    "transactionMemo": ""
  }
}
```

### 에러코드 목록

| 코드    | 설명                                             | 비고                  |
|-------|------------------------------------------------|---------------------|
| H1000 | HEADER 정보가 유효하지 않습니다.                          |
| H1001 | API 이름이 유효하지 않습니다.                             |
| H1002 | 전송일자 형식이 유효하지 않습니다.                            |
| H1003 | 전송시각 형식이 유효하지 않습니다.                            |
| H1004 | 가관코드가 유효하지 않습니다.                               |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다.                         |
| H1006 | API 서비스코드가 유효하지 않습니다.                          |
| H1010 | 기관거래고유번호가 유효하지 않습니다.                           |
| A1003 | 계좌번호가 유효하지 않습니다.                               |
| A1010 | 거래고유번호가 유효하지 않습니다.                             |
| A5004 | 원화 계좌만 가능합니다.                                  |
| Q1000 | 그 이외에 에러 메시지                                   |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. |

## 4.13 계좌 해지

**설명**

계좌를 해지합니다. 예금, 적금, 대출, 카드의 연결계좌인 경우 해지가 불가능합니다.
잔액이 0원인 계좌는 금액 반환 계좌번호를 작성하지 않아도 정상 해지됩니다.

### 요청 메시지 URL

| HTTP URL                                                                                  | HTTP Method |
|-------------------------------------------------------------------------------------------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/demandDeposit/deleteDemandDepositAccount | POST |

### 요청 메시지 명세

| 변수명             | 설명         | TYPE   | 길이 | 필수 | 비고                      |
|-----------------|------------|--------|----|----|-------------------------|
| Header          | 공통         |        |    | Y  |                         |
| accountNo       | 계좌번호       | String | 16 | Y  |                         |
| refundAccountNo | 금액 반환 계좌번호 | String | 16 | N  | 해지 계좌번호의 잔액이 0일 시 생략 가능 |

### 요청 메시지 형태
```json
{
  "Header": {
    "apiName": "deleteDemandDepositAccount",
    "transmissionDate": "20240401",
    "transmissionTime": "112000",
    "institutionCode": "00100",
    "fintechAppNo": "001",
    "apiServiceCode": "deleteDemandDepositAccount",
    "institutionTransactionUniqueNo": "20240215121212123455",
    "apiKey": "6a028e66ddbf42a6b783d78963163e29",
    "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
  },
  "accountNo": "0018770964252220",
  "refundAccountNo": "0324003842129948"
}
```

### 응답 메시지 명세

| 변수명                     | 설명        | TYPE   | 길이 | 필수 | 비고                     |
|-------------------------|-----------|--------|---|----|------------------------|
| Header                  | 공통        |        |   | Y  |                        |
| REC                     | 거래 목록     | List   |   | N  |
| status                  | 상태        | String | 16 | Y  |                        |
| accountNo               | 해지 계좌번호   | String | 16 | Y  |                        |
| refundAccountNo         | 금액 반환 계좌번호 | String | 16 | Y  |
| accountBalance          | 계좌 해지 잔액  | String |   | Y  |

### 응답 메시지 형태
```json
{
  "Header": {
    "responseCode": "H0000",
    "responseMessage": "정상처리 되었습니다.",
    "apiName": "deleteDemandDepositAccount",
    "transmissionDate": "20240401",
    "transmissionTime": "112000",
    "institutionCode": "00100",
    "apiKey": "6a028e66ddbf42a6b783d78963163e29",
    "apiServiceCode": "deleteDemandDepositAccount",
    "institutionTransactionUniqueNo": "20240215121212123455"
  },
  "REC": {
    "status": "CLOSED",
    "accountNo": "0018770964252220",
    "refundAccountNo": "0324003842129948",
    "accountBalance": "0"
  }
}
```

### 에러코드 목록

| 코드    | 설명                                             | 비고                  |
|-------|------------------------------------------------|---------------------|
| H1000 | HEADER 정보가 유효하지 않습니다.                          |
| H1001 | API 이름이 유효하지 않습니다.                             |
| H1002 | 전송일자 형식이 유효하지 않습니다.                            |
| H1003 | 전송시각 형식이 유효하지 않습니다.                            |
| H1004 | 가관코드가 유효하지 않습니다.                               |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다.                         |
| H1006 | API 서비스코드가 유효하지 않습니다.                          |
| H1007 | 기관거래고유번호가 중복된 값입니다.                            |
| H1008 | API_KEY가 유효하지 않습니다.                            |
| H1009 | USER_KEY가 유효하지 않습니다.                           |
| H1010 | 기관거래고유번호가 유효하지 않습니다.                           |
| A1003 | 계좌번호가 유효하지 않습니다.                               |
| A1068 | 예금, 적금 계좌에서 연결계좌로 사용 중인 계좌는 삭제가 불가합니다.         |
| A1069 | 카드 계좌에서 연결계좌로 사용 중인 계좌는 삭제가 불가합니다.             |
| A1070 | 대출 계좌에서 출금계좌로 사용 중인 계좌는 삭제가 불가합니다.             |
| A1095 | 같은 통화 계좌만 이체가 가능합니다.                           |
| A1010 | 거래고유번호가 유효하지 않습니다.                             |
| A5004 | 원화 계좌만 가능합니다.                                  |
| Q1000 | 그 이외에 에러 메시지                                   |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. |

# 5. 카드
---
## 5.1 카테고리 조회
설명
가맹점 등록을 위한 카테고리를 조회하는 API 입니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/inquireCategoryList | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | userKey 제외 |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireCategoryList",
        "transmissionDate": "20240409",
        "transmissionTime": "094600",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireCategoryList",
        "institutionTransactionUniqueNo": "20240215121212123555",
        "apiKey": "91841f63099c434e8190e992c56d2fe1"
    }
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 카테고리 정보 | | | Y | |
| categoryId | 카테고리ID | String | 20 | Y | |
| categoryName | 카테고리명 | String | 255 | Y | |
| categoryDescription | 카테고리 설명 | String | 255 | N | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "inquireCategoryList",
        "transmissionDate": "20240409",
        "transmissionTime": "094600",
        "institutionCode": "00100",
        "apiKey": "91841f63099c434e8190e992c56d2fe1",
        "apiServiceCode": "inquireCategoryList",
        "institutionTransactionUniqueNo": "20240215121212123555"
    },
    "REC": [
        {
            "categoryId": "CG-3fa85f6425e811e",
            "categoryName": "주유",
            "categoryDescription": ""
        },
        {
            "categoryId": "CG-4fa85f6425ad1d3",
            "categoryName": "대형마트",
            "categoryDescription": ""
        },
        {
            "categoryId": "CG-4fa85f6455cad4a",
            "categoryName": "교통",
            "categoryDescription": "(버스, 지하철, 택시)"
        },
        {
            "categoryId": "CG-6dd85f6425ez11o",
            "categoryName": "교육/육아",
            "categoryDescription": ""
        },
        {
            "categoryId": "CG-7fa85f6425bc311",
            "categoryName": "통신",
            "categoryDescription": "(전화요금, 인터넷 이용료, 케이블TV 업종)"
        },
        {
            "categoryId": "CG-8fa85f6425e1123",
            "categoryName": "해외",
            "categoryDescription": "(해외직구)"
        },
        {
            "categoryId": "CG-9ca85f66311a23d",
            "categoryName": "생활",
            "categoryDescription": "(음식점, 커피전문점, 편의점, 약국 ..)"
        }
    ]
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 5.2 가맹점 등록
설명
카테고리 조회 후 가맹점을 등록합니다.
카테고리 하위로 다양한 가맹점을 생성할 수 있으며, 추후 등록된 가맹점 목록 내에서 카드 결제를 할 수 있습니다.
가맹점 목록 조회 API를 통해 샘플 데이터를 참고하여 가맹점을 등록할 수 있습니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/createMerchant | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | userKey 제외 |
| categoryId | 카테고리ID | String | 20 | Y | |
| merchantName | 가맹점명 | String | 100 | Y | 카테고리에 맞는 가맹점명 입력 (ex. 이마트, 에쓰오일, 지하철 등) |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "createMerchant",
        "transmissionDate": "20240409",
        "transmissionTime": "094800",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "createMerchant",
        "institutionTransactionUniqueNo": "20240215121212123553",
        "apiKey": "91841f63099c434e8190e992c56d2fe1"
    },
    "categoryId": "CG-4fa85f6425ad1d3",
    "merchantName": "코스트코"
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 가맹점 정보 | | | Y | |
| merchantId | 가맹점ID | Long | | Y | |
| categoryId | 카테고리ID | String | 20 | Y | |
| categoryName | 카테고리명 | String | 255 | Y | |
| merchantName | 가맹점명 | String | 100 | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "createMerchant",
        "transmissionDate": "20240409",
        "transmissionTime": "094800",
        "institutionCode": "00100",
        "apiKey": "91841f63099c434e8190e992c56d2fe1",
        "apiServiceCode": "createMerchant",
        "institutionTransactionUniqueNo": "20240215121212123553"
    },
    "REC": [
        {
            "categoryId": "CG-9ca85f66311a23d",
            "categoryName": "생활",
            "merchantId": "1",
            "merchantName": "스타벅스"
        },
        {
            "categoryId": "CG-4fa85f6455cad4a",
            "categoryName": "교통",
            "merchantId": "2",
            "merchantName": "지하철"
        },
        {
            "categoryId": "CG-4fa85f6425ad1d3",
            "categoryName": "대형마트",
            "merchantId": "3",
            "merchantName": "코스트코"
        }
    ]
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| A1042 | 카테고리 ID가 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 5.3 카드사 조회
설명
카드 상품 등록 시 필요한 카드사 코드를 조회하는 API입니다.
카드사를 조회하여 각 카드 상품을 만들 수 있습니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/inquireCardIssuerCodes | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | userKey 제외 |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireCardIssuerCodes",
        "transmissionDate": "20240409",
        "transmissionTime": "095000",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireCardIssuerCodes",
        "institutionTransactionUniqueNo": "20240215121212123554",
        "apiKey": "91841f63099c434e8190e992c56d2fe1"
    }
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 카드사 정보 | List | | Y | |
| cardIssuerCode | 카드사 코드 | String | 4 | Y | |
| cardIssuerName | 카드사명 | String | 20 | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "inquireCardIssuerCodesList",
        "transmissionDate": "20240409",
        "transmissionTime": "095900",
        "institutionCode": "00100",
        "apiKey": "91841f63099c434e8190e992c56d2fe1",
        "apiServiceCode": "inquireCardIssuerCodesList",
        "institutionTransactionUniqueNo": "20240215121212123553"
    },
    "REC": [
        {
            "cardIssuerCode": "1001",
            "cardIssuerName": "KB국민카드"
        },
        {
            "cardIssuerCode": "1002",
            "cardIssuerName": "삼성카드"
        }
    ]
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 5.4 카드 상품 등록
설명
카드사별 카드 상품을 등록합니다. 
카드고리별 카드 혜택을 설정하여 추후 실적에 따라 금액을 할인받을 수 있습니다.
카드 혜택은 반드시 하나 이상 지정되어야 하며, 기준실적이 0일 경우, 조건 없이 혜택이 적용됩니다.
카드 상품 조회 API를 통해 샘플 데이터를 참고하여 상품을 등록할 수 있습니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/createCreditCardProduct | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | userKey 제외 |
| cardIssuerCode | 카드사 코드 | String | 4 | Y | |
| cardName | 카드명 | String | 20 | Y | |
| baselinePerformance | 기준 실적 | Long | | Y | 단위(원) |
| maxBenefitLimit | 최대 혜택 한도 | Long | | Y | 단위(원) |
| cardDescription | 카드 설명 | String | 255 | N | |
| cardBenefits | 카드 혜택 정보 | List | | Y | |
| categoryId | 카테고리ID | String | 40 | Y | |
| discountRate | 할인율 | Double | | Y | 단위(%) |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "createCreditCardProduct",
        "transmissionDate": "20240409",
        "transmissionTime": "095900",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "createCreditCardProduct",
        "institutionTransactionUniqueNo": "20240215121212123579",
        "apiKey": "91841f63099c434e8190e992c56d2fe1"
    },
    "cardIssuerCode": "1003",
    "cardName": "디지로카 London",
    "baselinePerformance": "700000",
    "maxBenefitLimit": "130000",
    "cardDescription": "생활 20%할인, 교통 10% 할인, 대형마트 5% 할인",
    "cardBenefits": [
        {
            "categoryId": "CG-9ca85f66311a23d",
            "discountRate": "20"
        },
        {
            "categoryId": "CG-4fa85f6455cad4a",
            "discountRate": "10"
        },
        {
            "categoryId": "CG-4fa85f6425ad1d3",
            "discountRate": "5"
        }
    ] 
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 등록된 카드 상품 정보 | | | Y | |
| cardUniqueNo | 카드 상품 고유번호 | String | 40 | Y | |
| cardIssuerCode | 카드사 코드 | String | 10 | Y | |
| cardIssuerName | 카드사명 | String | 20 | Y | |
| cardName | 카드명 | String | 100 | Y | |
| cardTypeCode | 카드 종류 코드 | String | 1 | Y | 1: 신용카드 |
| cardTypeName | 카드 종류명 | String | 20 | Y | |
| baselinePerformance | 기준 실적 | Long | | Y | |
| maxBenefitLimit | 최대 혜택 한도 | Long | | Y | |
| cardDescription | 카드 설명 | String | 255 | N | |
| cardBenefitsInfo | 카드 혜택 정보 | List | | Y | |
| categoryId | 카테고리ID | String | 40 | Y | |
| categoryName | 카테고리명 | String | 255 | Y | |
| discountRate | 할인율 | Double | | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "createCreditCardProduct",
        "transmissionDate": "20240409",
        "transmissionTime": "095900",
        "institutionCode": "00100",
        "apiKey": "91841f63099c434e8190e992c56d2fe1",
        "apiServiceCode": "createCreditCardProduct",
        "institutionTransactionUniqueNo": "20240215121212123579"
    },
    "REC": {
        "cardUniqueNo": "1003-a139e9f23f1a4cc",
        "cardIssuerCode": "1003",
        "cardIssuerName": "롯데카드",
        "cardName": "디지로카 London",
        "cardTypeCode": "1",
        "cardTypeName": "신용카드",
        "baselinePerformance": "700000",
        "maxBenefitLimit": "130000",
        "cardDescription": "생활 20%할인",
        "cardBenefitsInfo": [
            {
                "categoryId": "CG-9ca85f66311a23d",
                "categoryName": "생활",
                "discountRate": "20.0"
            },
            {
                "categoryId": "CG-4fa85f6455cad4a",
                "categoryName": "교통",
                "discountRate": "10.0"
            },
            {
                "categoryId": "CG-4fa85f6425ad1d3",
                "categoryName": "대형마트",
                "discountRate": "5.0"
            }
        ]
    }
}
```

### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| A1042 | 카테고리 ID가 유효하지 않습니다. | |
| A1043 | 카드사 코드가 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 5.5 카드 상품 조회
설명
카드사별 카드 상품 목록을 조회합니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/inquireCreditCardList | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | userKey 제외 |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireCreditCardList",
        "transmissionDate": "20240409",
        "transmissionTime": "100100",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireCreditCardList",
        "institutionTransactionUniqueNo": "20240215121212123553",
        "apiKey": "91841f63099c434e8190e992c56d2fe1"
    }
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 카드 상품 리스트 | List | | Y | |
| cardUniqueNo | 카드 상품 고유번호 | String | 40 | Y | |
| cardIssuerCode | 카드사 코드 | String | 10 | Y | |
| cardIssuerName | 카드사명 | String | 20 | Y | |
| cardName | 카드명 | String | 100 | Y | |
| cardTypeCode | 카드 종류 코드 | String | 1 | Y | 1: 신용카드 |
| cardTypeName | 카드 종류명 | String | 20 | Y | |
| baselinePerformance | 기준 실적 | Long | | Y | |
| maxBenefitLimit | 최대 혜택 한도 | Long | | Y | |
| cardDescription | 카드 설명 | String | 255 | N | |
| cardBenefitsInfo | 카드 혜택 정보 | List | | Y | |
| categoryId | 카테고리ID | String | 40 | Y | |
| categoryName | 카테고리명 | String | 255 | Y | |
| discountRate | 할인율 | Double | | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "inquireCreditCardList",
        "transmissionDate": "20240409",
        "transmissionTime": "100100",
        "institutionCode": "00100",
        "apiKey": "91841f63099c434e8190e992c56d2fe1",
        "apiServiceCode": "inquireCreditCardList",
        "institutionTransactionUniqueNo": "20240215121212123553"
    },
    "REC": [
        {
            "cardUniqueNo": "1003-a139e9f23f1a4cc",
            "cardIssuerCode": "1003",
            "cardIssuerName": "롯데카드",
            "cardName": "디지로카 London",
            "cardTypeCode": "1",
            "cardTypeName": "신용카드",
            "baselinePerformance": "700000",
            "maxBenefitLimit": "130000",
            "cardDescription": "생활 20%할인, 교통 10% 할인, 대형마트 5% 할인",
            "cardBenefitsInfo": [
                {
                    "categoryId": "CG-9ca85f66311a23d",
                    "categoryName": "생활",
                    "discountRate": "20.0"
                },
                {
                    "categoryId": "CG-4fa85f6455cad4a",
                    "categoryName": "교통",
                    "discountRate": "10.0"
                },
                {
                    "categoryId": "CG-4fa85f6425ad1d3",
                    "categoryName": "대형마트",
                    "discountRate": "5.0"
                }
            ]
        },
        {
            "cardUniqueNo": "1005-2d29fc2343024a4",
            "cardIssuerCode": "1005",
            "cardIssuerName": "신한카드",
            "cardName": "신한 TRAVEL 카드",
            "cardTypeCode": "1",
            "cardTypeName": "신용카드",
            "baselinePerformance": "100000",
            "maxBenefitLimit": "100000",
            "cardDescription": "해외 결제시 15% 할인",
            "cardBenefitsInfo": [
                {
                    "categoryId": "CG-8fa85f6425e1123",
                    "categoryName": "해외",
                    "discountRate": "15.0"
                }
            ]
        }
    ]
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 5.6 카드 생성
설명
카드 상품을 조회한 후, 상품 고유번호를 통해 사용자의 카드를 생성합니다.
카드 생성 시 카드와 연결할 수시입출금 계좌번호와 청구일을 입력해야 합니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/createCreditCard | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| cardUniqueNo | 카드 상품 고유번호 | String | 20 | Y | |
| withdrawalAccountNo | 출금 계좌번호 | String | 16 | Y | 수시입출금 계좌번호 |
| withdrawalDate | 청구일 | String | 10 | Y | 월:1, 화:2, 수:3, 목:4, 금:5, 토:6, 일:7 |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "createCreditCard",
        "transmissionDate": "20240409",
        "transmissionTime": "103500",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "createCreditCard",
        "institutionTransactionUniqueNo": "20240215121212123556",
        "apiKey": "91841f63099c434e8190e992c56d2fe1",
        "userKey": "6816c0c0-ec9e-4f62-8092-5a99d84f02cd"
    },
    "cardUniqueNo": "1003-a139e9f23f1a4cc",
    "withdrawalAccountNo": "032355504232351",
    "withdrawalDate": "4"
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 생성된 카드 정보 | | | Y | |
| cardNo | 카드번호 | String | 16 | Y | |
| cvc | CVC | String | 3 | Y | |
| cardUniqueNo | 카드 상품 고유번호 | String | 40 | Y | |
| cardIssuerCode | 카드사 코드 | String | 10 | Y | |
| cardIssuerName | 카드사명 | String | 20 | Y | |
| cardName | 카드명 | String | 100 | Y | |
| cardTypeCode | 카드 종류 코드 | String | 1 | Y | |
| cardTypeName | 카드 종류명 | String | 20 | Y | |
| baselinePerformance | 기준 실적 | Long | | Y | |
| maxBenefitLimit | 최대 혜택 한도 | Long | | Y | |
| cardDescription | 카드 설명 | String | 255 | N | |
| cardExpiryDate | 카드 유효기간 | String | 8 | Y | YYYYMMDD |
| withdrawalAccountNo | 출금 계좌번호 | String | 16 | Y | |
| withdrawalDate | 청구일 | String | 2 | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "createCreditCard",
        "transmissionDate": "20240409",
        "transmissionTime": "103500",
        "institutionCode": "00100",
        "apiKey": "91841f63099c434e8190e992c56d2fe1",
        "apiServiceCode": "createCreditCard",
        "institutionTransactionUniqueNo": "20240215121212123556"
    },
    "REC": {
        "cardNo": "1003622654847049",
        "cvc": "713",
        "cardUniqueNo": "1003-a139e9f23f1a4cc",
        "cardIssuerCode": "1003",
        "cardIssuerName": "롯데카드",
        "cardName": "디지로카 SEOUL",
        "baselinePerformance": "0",
        "maxBenefitLimit": "200000",
        "cardDescription": "생활 20%할인",
        "cardExpiryDate": "20290409",
        "withdrawalAccountNo": "032355504232351",
        "withdrawalDate": "4"
    }
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1009 | USER_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| A1023 | 상품고유번호가 유효하지 않습니다. | |
| A1003 | 계좌번호가 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 5.7 내 카드 목록 조회
설명
사용자가 보유한 카드 목록을 조회합니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/inquireSignUpCreditCardList | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireSignUpCreditCardList",
        "transmissionDate": "20240409",
        "transmissionTime": "103600",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireSignUpCreditCardList",
        "institutionTransactionUniqueNo": "20240215121212123557",
        "apiKey": "91841f63099c434e8190e992c56d2fe1",
        "userKey": "6816c0c0-ec9e-4f62-8092-5a99d84f02cd"
    }
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 카드 목록 | List | | N | 발급된 카드가 없는 경우 응답 JSON에 존재하지 않음 |
| cardNo | 카드번호 | String | 16 | Y | |
| cvc | CVC | String | 3 | Y | |
| cardUniqueNo | 카드 상품 고유번호 | String | 40 | Y | |
| cardIssuerCode | 카드사 코드 | String | 10 | Y | |
| cardIssuerName | 카드사명 | String | 20 | Y | |
| cardName | 카드명 | String | 100 | Y | |
| cardTypeCode | 카드 종류 코드 | String | 1 | Y | |
| cardTypeName | 카드 종류명 | String | 20 | Y | |
| baselinePerformance | 기준 실적 | Long | | Y | |
| maxBenefitLimit | 최대 혜택 한도 | Long | | Y | |
| cardDescription | 카드 설명 | String | 255 | N | |
| cardExpiryDate | 카드 유효기간 | String | 8 | Y | YYYYMMDD |
| withdrawalAccountNo | 출금 계좌번호 | String | 16 | Y | |
| withdrawalDate | 청구일 | String | 2 | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "inquireSignUpCreditCardList",
        "transmissionDate": "20240409",
        "transmissionTime": "103600",
        "institutionCode": "00100",
        "apiKey": "91841f63099c434e8190e992c56d2fe1",
        "apiServiceCode": "inquireSignUpCreditCardList",
        "institutionTransactionUniqueNo": "20240215121212123557"
    },
    "REC": [
        {
            "cardNo": "1003198565339181",
            "cvc": "149",
            "cardUniqueNo": "1003-a139e9f23f1a4cc",
            "cardIssuerCode": "1003",
            "cardIssuerName": "롯데카드",
            "cardName": "디지로카 SEOUL",
            "baselinePerformance": "0",
            "maxBenefitLimit": "200000",
            "cardDescription": "생활 20%할인",
            "cardExpiryDate": "20290409",
            "withdrawalAccountNo": "032355504232351",
            "withdrawalDate": "4"
        },
        {
            "cardNo": "1005518816096479",
            "cvc": "725",
            "cardUniqueNo": "1005-992db475fbb944c",
            "cardIssuerCode": "1005",
            "cardIssuerName": "신한카드",
            "cardName": "신한 TRAVEL 카드",
            "baselinePerformance": "100000",
            "maxBenefitLimit": "100000",
            "cardDescription": "해외 결제시 15% 할인",
            "cardExpiryDate": "20290403",
            "withdrawalAccountNo": "032355504232351",
            "withdrawalDate": "1"
        }
    ]
}
```

### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1009 | USER_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 5.8 가맹점 목록 조회
설명
카드 결제에 필요한 가맹점 목록을 조회합니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/inquireMerchantList | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | userKey 제외 |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireMerchantList",
        "transmissionDate": "20240408",
        "transmissionTime": "135600",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireMerchantList",
        "institutionTransactionUniqueNo": "20240215121212123551",
        "apiKey": "21d5e78661d7490895eaebb24f1dfc42"
    }
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 가맹점 목록 | List | | Y | |
| categoryId | 카테고리ID | String | 20 | Y | |
| categoryName | 카테고리명 | String | 255 | Y | |
| merchantId | 가맹점ID | Long | | Y | |
| merchantName | 가맹점명 | String | 100 | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "inquireMerchantList",
        "transmissionDate": "20240408",
        "transmissionTime": "135600",
        "institutionCode": "00100",
        "apiKey": "21d5e78661d7490895eaebb24f1dfc42",
        "apiServiceCode": "inquireMerchantList",
        "institutionTransactionUniqueNo": "20240215121212123551"
    },
    "REC": [
        {
            "categoryId": "CG-4fa85f6425ad1d3",
            "categoryName": "대형마트",
            "merchantId": "1",
            "merchantName": "코스트코"
        },
        {
            "categoryId": "CG-4fa85f6425ad1d3",
            "categoryName": "대형마트",
            "merchantId": "2",
            "merchantName": "홈플러스"
        },
        {
            "categoryId": "CG-8fa85f6425e1123",
            "categoryName": "해외",
            "merchantId": "3",
            "merchantName": "알리 익스프레스"
        },
        {
            "categoryId": "CG-8fa85f6425e1123",
            "categoryName": "해외",
            "merchantId": "4",
            "merchantName": "아마존 익스프레스"
        },
        {
            "categoryId": "CG-7fa85f6425bc311",
            "categoryName": "통신",
            "merchantId": "5",
            "merchantName": "SKT"
        },
        {
            "categoryId": "CG-7fa85f6425bc311",
            "categoryName": "통신",
            "merchantId": "6",
            "merchantName": "LG 유플러스"
        },
        {
            "categoryId": "CG-9ca85f66311a23d",
            "categoryName": "생활",
            "merchantId": "7",
            "merchantName": "스타벅스"
        },
        {
            "categoryId": "CG-9ca85f66311a23d",
            "categoryName": "생활",
            "merchantId": "8",
            "merchantName": "김밥천국"
        },
        {
            "categoryId": "CG-9ca85f66311a23d",
            "categoryName": "생활",
            "merchantId": "9",
            "merchantName": "뚜레쥬르"
        }
    ]
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 5.9 카드 결제
설명
조회한 가맹점에서 카드 결제합니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/createCreditCardTransaction | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| cardNo | 카드번호 | String | 16 | Y | |
| cvc | 카드보안코드 | String | 3 | Y | |
| merchantId | 가맹점ID | Long | | Y | |
| paymentBalance | 거래금액 | Long | | Y | |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "createCreditCardTransaction",
        "transmissionDate": "20240408",
        "transmissionTime": "135600",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "createCreditCardTransaction",
        "institutionTransactionUniqueNo": "20240215121212123571",
        "apiKey": "21d5e78661d7490895eaebb24f1dfc42",
        "userKey": "4dfb0125-27c9-4ab1-9c72-28772c59894a"
    },
    "cardNo": "1005518816096479",
    "cvc": "725",
    "merchantId": "1",
    "paymentBalance": "500000"
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 결제 정보 | | | Y | |
| transactionUniqueNo | 거래고유번호 | Long | | Y | |
| categoryId | 카테고리ID | String | 20 | Y | |
| categoryName | 카테고리명 | String | 255 | Y | |
| merchantId | 가맹점ID | Long | | Y | |
| merchantName | 가맹점명 | String | 100 | Y | |
| transactionDate | 거래일자 | String | 8 | Y | YYYYMMDD |
| transactionTime | 거래시각 | String | 6 | Y | HHMMSS |
| paymentBalance | 거래금액 | Long | | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "createCreditCardTransaction",
        "transmissionDate": "20240408",
        "transmissionTime": "135600",
        "institutionCode": "00100",
        "apiKey": "21d5e78661d7490895eaebb24f1dfc42",
        "apiServiceCode": "createCreditCardTransaction",
        "institutionTransactionUniqueNo": "20240215121212123571"
    },
    "REC": {
        "transactionUniqueNo": "12",
        "categoryId": "CG-4fa85f6425ad1d3",
        "categoryName": "대형마트",
        "merchantId": "1",
        "merchantName": "코스트코",
        "transactionDate": "20240408",
        "transactionTime": "135242",
        "paymentBalance": "500000"
    }
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1009 | USER_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| A1054 | 카드번호가 유효하지 않습니다. | |
| A1055 | CVC 번호가 유효하지 않습니다. | |
| A1056 | 가맹점 ID가 유효하지 않습니다. | |
| A1057 | 결제 금액이 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 5.10 카드 결제 내역 조회
설명
카드 결제한 내역을 조회합니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/inquireCreditCardTransactionList | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| cardNo | 카드번호 | String | 16 | Y | |
| cvc | 카드보안코드 | String | 3 | Y | |
| startDate | 조회 시작일자 | String | 8 | Y | YYYYMMDD |
| endDate | 조회 종료일자 | String | 8 | Y | YYYYMMDD |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "inquireCreditCardTransactionList",
        "transmissionDate": "20240418",
        "transmissionTime": "131500",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "inquireCreditCardTransactionList",
        "institutionTransactionUniqueNo": "20240215121212123507",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29",
        "userKey": "2695628f-11a1-418e-b533-9ae19e0650ec"
    },
    "cardNo": "1005518816096479",
    "cvc": "725",
    "startDate": "20240101",
    "endDate": "20241231"
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 결제 내역 정보 | | | Y | |
| cardIssuerCode | 카드사코드 | String | 4 | Y | |
| cardIssuerName | 카드사명 | String | 20 | Y | |
| cardName | 카드명 | String | 100 | Y | |
| cardNo | 카드번호 | String | 16 | Y | |
| estimatedBalance | 청구예정금액 | Long | | Y | |
| transactionList | 카드거래내역 | List | | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "inquireCreditCardTransactionList",
        "transmissionDate": "20240418",
        "transmissionTime": "131500",
        "institutionCode": "00100",
        "apiKey": "6a028e66ddbf42a6b783d78963163e29",
        "apiServiceCode": "inquireCreditCardTransactionList",
        "institutionTransactionUniqueNo": "20240215121212123507"
    },
    "REC": {
        "cardIssuerCode": "1005",
        "cardIssuerName": "신한카드",
        "cardName": "신한 TRAVEL 카드",
        "cardNo": "1005518816096479",
        "estimatedBalance": "2000000",
        "transactionList": [
            {
                "transactionUniqueNo": "20",
                "categoryId": "CG-3fa85f6425e811e",
                "categoryName": "주유",
                "merchantId": "1",
                "merchantName": "SK 에너지",
                "transactionDate": "20240418",
                "transactionTime": "094431",
                "transactionBalance": "1000000",
                "cardStatus": "승인",
                "billStatementsYn": "N",
                "billStatementsStatus": "미결제"
            },
            {
                "transactionUniqueNo": "19",
                "categoryId": "CG-3fa85f6425e811e",
                "categoryName": "주유",
                "merchantId": "1",
                "merchantName": "SK 에너지",
                "transactionDate": "20240418",
                "transactionTime": "094421",
                "transactionBalance": "500000",
                "cardStatus": "승인",
                "billStatementsYn": "N",
                "billStatementsStatus": "미결제"
            }
        ]
    }
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1009 | USER_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| A1004 | 조회 시작일자가 유효하지 않습니다. | |
| A1005 | 조회 종료일자가 유효하지 않습니다. | |
| A1054 | 카드번호가 유효하지 않습니다. | |
| A1055 | CVC 번호가 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 5.11 카드 결제 취소
설명
거래 고유번호를 이용하여 결제를 취소합니다.
청구서가 발행된 거래의 경우 취소가 불가합니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/creditCard/deleteTransaction | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| cardNo | 카드번호 | String | 16 | Y | |
| cvc | 카드보안코드 | String | 3 | Y | |
| transactionUniqueNo | 거래고유번호 | Long | | Y | |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "deleteTransaction",
        "transmissionDate": "20240408",
        "transmissionTime": "140200",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "deleteTransaction",
        "institutionTransactionUniqueNo": "20240215121212123561",
        "apiKey": "21d5e78661d7490895eaebb24f1dfc42",
        "userKey": "4dfb0125-27c9-4ab1-9c72-28772c59894a"
    },
    "cardNo": "1005518816096479",
    "cvc": "725",
    "transactionUniqueNo": "33"
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 카드 취소 내역 | | | Y | |
| transactionUniqueNo | 거래고유번호 | Long | | Y | |
| categoryId | 카테고리ID | String | 20 | Y | |
| categoryName | 카테고리명 | String | 255 | Y | |
| merchantId | 가맹점ID | Long | | Y | |
| merchantName | 가맹점명 | String | 100 | Y | |
| transactionDate | 거래일자 | String | 8 | Y | YYYYMMDD |
| transactionTime | 거래시각 | String | 6 | Y | HHMMSS |
| transactionBalance | 거래금액 | Long | | Y | |
| status | 청구금액 결제 상태 | String | 20 | Y | CANCEL (취소) |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "deleteTransaction",
        "transmissionDate": "20240408",
        "transmissionTime": "161900",
        "institutionCode": "00100",
        "apiKey": "21d5e78661d7490895eaebb24f1dfc42",
        "apiServiceCode": "deleteTransaction",
        "institutionTransactionUniqueNo": "20240215121212123563"
    },
    "REC": {
        "transactionUniqueNo": "33",
        "categoryId": "CG-4fa85f6425ad1d3",
        "categoryName": "대형마트",
        "merchantId": "2",
        "merchantName": "홈플러스",
        "transactionDate": "20240408",
        "transactionTime": "162147",
        "transactionBalance": "30000",
        "status": "CANCEL"
    }
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1009 | USER_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| A1010 | 거래고유번호가 유효하지 않습니다. | |
| A1054 | 카드번호가 유효하지 않습니다. | |
| A1055 | CVC 번호가 유효하지 않습니다. | |
| A1058 | 청구 완료된 거래내역은 취소가 불가합니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---

# 6. 1원 인증
---
## 6.1 1원 송금
설명
회원의 실명 계좌를 확인하기 위해 기업명과 인증코드를 포함하여 1원을 송금합니다.
인증코드는 4자리 숫자로 랜덤 생성되며, 기업명은 앱 식별을 위해 앱 관리자가(교육생) 입력합니다.
인증코드는 거래 내역에서 '기업명 인증코드' 형식으로 조회됩니다.
예시
- 기업명: SSAFY
- 인증코드: 1234
- 거래 내역: SSAFY 1234
> 원화 수시입출금 상품에만 사용 가능합니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/accountAuth/openAccountAuth | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
| authText | 기업명 | String | 20 | Y | 회사 이니셜, 메시지 등을 통해 앱 관리자가(교육생) 본인을 식별할 수 있도록 입력 |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "openAccountAuth",
        "transmissionDate": "20240723",
        "transmissionTime": "152345",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "openAccountAuth",
        "institutionTransactionUniqueNo": "20240723152345666098",
        "apiKey": "e8fb2ac291804bc98834ff7bcef7e340",
        "userKey": "633d65a0-67c4-48b2-9bbf-94b948d8e141"
    },
    "accountNo": "0011214764051239",
    "authText": "SSAFY"
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 인증 송금 정보 | | | Y | |
| transactionUniqueNo | 거래 고유번호 | Long | | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "openAccountAuth",
        "transmissionDate": "20240723",
        "transmissionTime": "152345",
        "institutionCode": "00100",
        "apiKey": "e8fb2ac291804bc98834ff7bcef7e340",
        "apiServiceCode": "openAccountAuth",
        "institutionTransactionUniqueNo": "20240723152345666098"
    },
    "REC": {
        "transactionUniqueNo": "7",
        "accountNo": "0011214764051239"
    }
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| A1001 | 은행코드가 유효하지 않습니다. | |
| A1003 | 계좌번호가 유효하지 않습니다. | |
| A1089 | 기업명이 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---
## 6.2 1원 송금 검증
설명
송금 내역에서 조회되는 기업명, 인증코드와 입력한 기업명, 인증코드가 일치하는지 검증합니다.
계좌거래내역조회에서 인증코드를 확인할 수 있습니다.
### 요청 메시지 URL
| HTTP URL | HTTP Method |
|----------|-------------|
| https://finopenapi.ssafy.io/ssafy/api/v1/edu/accountAuth/checkAuthCode | POST |
### 요청 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
| authText | 기업명 | String | 20 | Y | 앱 관리자가 본인을 식별할 수 있도록 입력한 문자 |
| authCode | 인증코드 | String | 16 | Y | 0000 (숫자 4자리) |
### 요청 메시지 형태
```json
{
    "Header": {
        "apiName": "checkAuthCode",
        "transmissionDate": "20240723",
        "transmissionTime": "152415",
        "institutionCode": "00100",
        "fintechAppNo": "001",
        "apiServiceCode": "checkAuthCode",
        "institutionTransactionUniqueNo": "20240723152415461262",
        "apiKey": "e8fb2ac291804bc98834ff7bcef7e340",
        "userKey": "633d65a0-67c4-48b2-9bbf-94b948d8e141"
    },
    "accountNo": "0011214764051239",
    "authText": "SSAFY",
    "authCode": "8212"
}
```
### 응답 메시지 명세
| 변수명 | 설명 | TYPE | 길이 | 필수 | 비고 |
|--------|------|------|------|------|------|
| Header | 공통 | | | Y | |
| REC | 인증 검증 정보 | | | Y | |
| status | 성공 여부 | String | 10 | Y | SUCCESS, FAIL |
| transactionUniqueNo | 거래 고유번호 | Long | | Y | |
| accountNo | 계좌번호 | String | 16 | Y | |
### 응답 메시지 형태
```json
{
    "Header": {
        "responseCode": "H0000",
        "responseMessage": "정상처리 되었습니다.",
        "apiName": "checkAuthCode",
        "transmissionDate": "20240723",
        "transmissionTime": "152415",
        "institutionCode": "00100",
        "apiKey": "e8fb2ac291804bc98834ff7bcef7e340",
        "apiServiceCode": "checkAuthCode",
        "institutionTransactionUniqueNo": "20240723152415461262"
    },
    "REC": {
        "status": "SUCCESS",
        "transactionUniqueNo": "7",
        "accountNo": "0011214764051239"
    }
}
```
### 에러코드 목록
| 코드 | 설명 | 비고 |
|------|------|------|
| H1000 | HEADER 정보가 유효하지 않습니다. | |
| H1001 | API 이름이 유효하지 않습니다. | |
| H1002 | 전송일자 형식이 유효하지 않습니다. | |
| H1003 | 전송시각 형식이 유효하지 않습니다. | |
| H1004 | 기관코드가 유효하지 않습니다. | |
| H1005 | 핀테크 앱 일련번호가 유효하지 않습니다. | |
| H1006 | API 서비스코드가 유효하지 않습니다. | |
| H1007 | 기관거래고유번호가 중복된 값입니다. | |
| H1008 | API_KEY가 유효하지 않습니다. | |
| H1010 | 기관거래고유번호가 유효하지 않습니다. | |
| A1001 | 은행코드가 유효하지 않습니다. | |
| A1003 | 계좌번호가 유효하지 않습니다. | |
| A1086 | 인증코드 발급 기록이 없습니다. | |
| A1087 | 인증 시간이 만료되었습니다. | |
| A1088 | 인증코드가 일치하지 않습니다. | |
| A1089 | 기업명이 유효하지 않습니다. | |
| A1090 | 인증코드가 유효하지 않습니다. | |
| Q1000 | 그 이외에 에러 메시지 | |
| Q1001 | 요청 본문의 형식이 잘못되었습니다. JSON 형식 또는 데이터 타입을 확인해 주세요. | |
---