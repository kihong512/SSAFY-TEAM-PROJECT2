# 정산 API

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/meetings/{meetingId}` |
| 인증 | 필요 |
| Content-Type | `application/json` |

## 구현 규칙

- 정산 생성과 정산 완료는 `OWNER`만 가능하다.
- 멤버 정산 상태는 `PENDING`, `PROCESSING`, `PAID`를 사용한다.
- 공개 응답에서는 `PAID`를 `COMPLETED`로 반환한다.
- 중복 완료는 조건부 `update`로 막는다.
- 연체 이자는 스케줄러가 일 단위로 누적 반영한다.

## 엔드포인트 목록

| Method | URI | 설명 |
|--------|-----|------|
| GET | `/api/v1/meetings/{meetingId}/fees` | 정산 현황 조회 |
| POST | `/api/v1/meetings/{meetingId}/settlements` | 정산 생성 |
| PATCH | `/api/v1/meetings/{meetingId}/settlements/{feeEventId}/complete` | 정산 이벤트 종료 |
| PATCH | `/api/v1/meetings/{meetingId}/settlements/{feeEventId}/members/{memberId}` | 특정 사용자 납부 완료 처리 |

## 요청 규격

### 정산 생성

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| totalAmount | Long | Y | 총 정산 금액 |
| description | String | Y | 정산 설명 |
| type | String | Y | `EQUAL`, `RANDOM`, `RESCUE`, `REGULAR` |
| targetMemberIds | Array<Long> | Y | 정산 대상 멤버 ID |
| memberAmounts | Array | N | `RANDOM` 정산 시 필수 |
| rescueMemberIds | Array<Long> | N | `RESCUE` 정산 시 제외할 멤버 ID |

### RANDOM용 memberAmounts 항목

| 필드 | 타입 | 설명 |
|------|------|------|
| memberId | Long | 멤버 ID |
| amount | Long | 배정 금액 |

## 응답 규격

### 정산 현황 항목

| 필드 | 타입 | 설명 |
|------|------|------|
| userName | String | 사용자명 |
| amount | Long | 납부 금액 |
| status | String | `PENDING`, `PROCESSING`, `COMPLETED` |

### 정산 생성 응답

| 필드 | 타입 | 설명 |
|------|------|------|
| feeEventId | Long | 정산 이벤트 ID |
| memberFees | Array | 멤버별 배정 금액 |

## 경로 변수 주의사항

- `memberId`는 `meeting_member_id`가 아니라 사용자 ID 기준으로 처리한다.

## 주요 오류 코드

| 코드 | 설명 |
|------|------|
| `MEETING_002` | 모임장 권한 필요 |
| `MEETING_003` | 모임 멤버가 아님 |
| `FEE_001` | 정산 이벤트를 찾을 수 없음 |
| `FEE_002` | 멤버 정산 정보를 찾을 수 없음 |
| `FEE_004` | 정산 상태가 올바르지 않음 |
| `FEE_005` | 이미 처리 중인 정산 |
| `FEE_006` | 정산 요청 값이 올바르지 않음 |
