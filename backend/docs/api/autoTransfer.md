# 자동이체 API

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/auto-transfers` |
| 인증 | 필요 |
| Content-Type | `application/json` |

## 구현 규칙

- 목적지는 `meetingId` 기반 또는 직접 입력 방식 중 하나를 사용한다.
- 출금 계좌는 사용자의 최신 활성 인증 계좌를 자동 사용한다.
- 매일 `00:05`에 해당 일자 자동이체를 실행한다.

## 엔드포인트 목록

| Method | URI | 설명 |
|--------|-----|------|
| GET | `/api/v1/auto-transfers` | 내 자동이체 목록 |
| POST | `/api/v1/auto-transfers` | 자동이체 생성 |
| DELETE | `/api/v1/auto-transfers/{autoTransferId}` | 자동이체 해제 |

## 생성 요청

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| meetingId | Long | N | 모임 공용 계좌를 목적지로 사용할 때 |
| depositBankCode | String | N | 직접 입력 목적지 은행 코드 |
| depositAccountNo | String | N | 직접 입력 목적지 계좌번호 |
| amount | Long | Y | 이체 금액 |
| transferDay | Integer | Y | 실행 일자, 1~31 |

## 응답 규격

### 목록 항목

| 필드 | 타입 | 설명 |
|------|------|------|
| autoTransferId | Long | 자동이체 ID |
| meetingName | String | 모임명, 직접 입력이면 `null` |
| depositAccount | String | 입금 계좌번호 |
| depositBankName | String | 입금 은행명 |
| withdrawalAccount | String | 출금 계좌번호 |
| amount | Long | 금액 |
| transferDay | Integer | 실행 일자 |
| nextTransferDate | String | 다음 실행일 |
| status | String | `ACTIVE`, `INACTIVE` |

### 생성 응답

```json
{
  "success": true,
  "data": {
    "autoTransferId": 1
  },
  "message": "자동 이체 설정이 완료되었습니다."
}
```

## 주요 오류 코드

| 코드 | 설명 |
|------|------|
| `AUTO_001` | 자동이체 설정을 찾을 수 없음 |
| `AUTO_003` | 중복된 자동이체 설정 |
| `AUTO_004` | 입금 계좌 정보 필요 |
| `ACCOUNT_001` | 사용할 계좌를 찾을 수 없음 |
| `MEETING_007` | 모임 공용 계좌가 없음 |
