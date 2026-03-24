# 계좌 API

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/accounts`, `/api/v1/meetings/{meetingId}/account` |
| 인증 | 필요 |
| Content-Type | `application/json` |

## 구현 규칙

- 계좌 목록과 거래내역 조회는 로컬 DB를 사용한다.
- 1원 인증과 이체는 SSAFY API를 먼저 호출한다.
- 이체 타임아웃은 `pending_transaction`에 적재한다.
- SSAFY 성공 후 로컬 저장 실패는 `failed_transaction`에 적재한다.

## 엔드포인트 목록

| Method | URI | 설명 |
|--------|-----|------|
| GET | `/api/v1/accounts/me` | 내 계좌 목록 |
| GET | `/api/v1/accounts/{accountId}/transactions` | 내 계좌 거래내역 |
| POST | `/api/v1/accounts/{accountId}/verify/send` | 1원 인증 발송 |
| POST | `/api/v1/accounts/{accountId}/verify/confirm` | 1원 인증 확인 |
| POST | `/api/v1/accounts/{accountId}/transfer` | 이체 |
| GET | `/api/v1/meetings/{meetingId}/account/transactions` | 모임 계좌 거래내역 |
| GET | `/api/v1/meetings/{meetingId}/account/transactions/calendar` | 모임 계좌 달력 집계 |

## 요청 규격

### 거래내역 조회 쿼리

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| year | String | Y | 예: `2026` |
| month | String | Y | 예: `03` |
| transactionType | String | N | 로컬 저장값 기준, `1` 입금 / `2` 출금 |
| category | String | N | 카테고리명 정확 일치 |

### 1원 인증 확인

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| authCode | String | Y | 인증 코드 |
| authText | String | Y | 송금 문구 |

### 이체

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| depositBankCode | String | Y | 입금 은행 코드 |
| depositAccountNo | String | Y | 입금 계좌번호 |
| transactionBalance | Long | Y | 이체 금액 |
| withdrawalAccountNo | String | Y | 출금 계좌번호 |

## 응답 규격

### 계좌 목록

| 필드 | 타입 | 설명 |
|------|------|------|
| accountId | Long | 계좌 ID |
| bankCode | String | 은행 코드 |
| bankName | String | 은행명 |
| accountNo | String | 계좌번호 |
| accountName | String | 계좌명 |
| accountBalance | Long | 로컬 잔액 캐시 |

### 거래내역 항목

| 필드 | 타입 | 설명 |
|------|------|------|
| transactionDate | String | `YYYY-MM-DD` |
| transactionTime | String | `HH:mm:ss` |
| transactionType | String | 저장 구분값 |
| transactionSummary | String | 거래 요약 |
| transactionBalance | Long | 거래 금액 |
| transactionAfterBalance | Long | 거래 후 잔액 |
| categoryName | String | 카테고리명 |
| merchantName | String | 가맹점명 |

### 달력 집계 항목

| 필드 | 타입 | 설명 |
|------|------|------|
| date | String | 날짜 |
| depositAmount | Long | 입금 합계 |
| withdrawalAmount | Long | 출금 합계 |

### 이체 성공 응답

```json
{
  "success": true,
  "data": null,
  "message": "이체가 완료되었습니다."
}
```

## 주요 오류 코드

| 코드 | 설명 |
|------|------|
| `ACCOUNT_001` | 계좌를 찾을 수 없음 |
| `ACCOUNT_002` | 본인 계좌가 아님 |
| `ACCOUNT_003` | 계좌 인증 필요 |
| `MEETING_003` | 모임 멤버가 아님 |
| `MEETING_007` | 모임 공용 계좌가 없음 |
| `SSAFY_001` | SSAFY API 오류 |
| `SSAFY_002` | SSAFY API 타임아웃 |
| `SSAFY_003` | 외부 거래 성공 후 로컬 저장 실패 |
