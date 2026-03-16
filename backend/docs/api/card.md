# 카드 API

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/cards` |
| 인증 | 필요 |
| Content-Type | `application/json` |

## 구현 규칙

- 카드 등록, 결제, 결제 취소는 SSAFY API를 먼저 호출한다.
- 결제 성공 시 로컬 카드 결제 이력과 계좌 미러 거래를 저장한다.
- `meetingId`가 포함된 결제는 비동기로 타임라인 DRAFT와 알림을 생성한다.
- 결제 취소 시 로컬 계좌 미러 거래도 입금 방향으로 반영한다.
- 외부 성공 후 로컬 저장 실패는 `failed_transaction`에 기록한다.

## 엔드포인트 목록

| Method | URI | 설명 |
|--------|-----|------|
| GET | `/api/v1/cards` | 내 카드 목록 |
| POST | `/api/v1/cards` | 카드 등록 |
| DELETE | `/api/v1/cards/{cardNo}` | 카드 삭제 |
| POST | `/api/v1/cards/{cardNo}/payment` | 카드 결제 |
| POST | `/api/v1/cards/payments/{paymentUniqueNo}/cancel` | 결제 취소 |

## 요청 규격

### 카드 등록

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| cardNo | String | Y | 카드번호 |
| cvc | String | Y | CVC |
| withdrawalAccountNo | String | Y | 연결 출금 계좌번호 |
| cardName | String | Y | 사용자 별칭 |

### 카드 결제

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| amount | Long | Y | 결제 금액 |
| merchantName | String | Y | 가맹점명 |
| meetingId | Long | N | 모임 결제일 경우 모임 ID |

## 응답 규격

### 카드 목록 항목

| 필드 | 타입 | 설명 |
|------|------|------|
| cardNo | String | 마스킹된 카드번호 |
| cardName | String | 사용자 별칭 |
| issuerName | String | 카드사명 |
| expiryDate | String | `YYYY-MM` |

### 결제 응답

```json
{
  "success": true,
  "data": {
    "paymentUniqueNo": "PAY-123456"
  },
  "message": "결제가 성공적으로 처리되었습니다."
}
```

## 비동기 후처리

- `meetingId`가 있는 결제는 `PHOTO_REQUEST`, `MOIM_PAID` 알림을 적재한다.
- 같은 시점에 타임라인 DRAFT를 생성한다.

## 주요 오류 코드

| 코드 | 설명 |
|------|------|
| `CARD_001` | 카드를 찾을 수 없음 |
| `CARD_002` | 이미 등록된 카드 |
| `CARD_003` | 결제 내역을 찾을 수 없음 |
| `MEETING_003` | 모임 멤버가 아님 |
| `SSAFY_001` | SSAFY API 오류 |
| `SSAFY_002` | SSAFY API 타임아웃 |
| `SSAFY_003` | 외부 거래 성공 후 로컬 저장 실패 |
