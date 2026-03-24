# 모임 API

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/meetings` |
| 인증 | 필요 |
| Content-Type | `application/json` |

## 구현 규칙

- 모임 생성과 수정에는 `meetingAccountId`가 필수다.
- 모임 역할은 `OWNER`, `MEMBER`만 사용한다.
- 공용 계좌는 하나의 활성 모임에만 연결할 수 있다.
- 모임 삭제는 soft delete이며 삭제 시 공용 계좌 연결을 해제한다.

## 엔드포인트 목록

| Method | URI | 설명 |
|--------|-----|------|
| POST | `/api/v1/meetings` | 모임 생성 |
| PATCH | `/api/v1/meetings/{meetingId}` | 모임 수정 |
| GET | `/api/v1/meetings/{meetingId}` | 모임 상세 조회 |
| POST | `/api/v1/meetings/join` | 초대 코드로 참여 |
| GET | `/api/v1/meetings?memberLimit=3` | 내 모임 목록 조회 |
| DELETE | `/api/v1/meetings/{meetingId}` | 모임 삭제 |
| GET | `/api/v1/meetings/{meetingId}/members` | 멤버 목록 조회 |

## 요청 DTO

### 생성 및 수정

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| title | String | Y | 모임 이름 |
| description | String | N | 설명 |
| coverImg | String | N | 커버 이미지 URL |
| duesAmount | Long | N | 정기 회비 금액 |
| duesDay | Integer | N | 회비 납부일, 1~31 |
| lateInterestRate | Double | N | 연체 이자율 |
| meetingAccountId | Long | Y | 연결할 공용 계좌 ID |

### 참여

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| inviteCode | String | Y | 8자리 초대 코드 |

## 응답 DTO

### 생성 응답

```json
{
  "success": true,
  "data": {
    "meetingId": 1,
    "inviteCode": "A1B2C3D4"
  },
  "message": "모임이 생성되었습니다."
}
```

### 상세 응답

| 필드 | 타입 | 설명 |
|------|------|------|
| title | String | 모임 이름 |
| inviteCode | String | 초대 코드 |
| members | Array | 멤버 목록 |
| members[].userId | Long | 사용자 ID |
| members[].userName | String | 사용자명 |
| members[].profileImg | String | 프로필 이미지 |
| members[].role | String | `OWNER` 또는 `MEMBER` |

### 목록 응답

| 필드 | 타입 | 설명 |
|------|------|------|
| meetingId | Long | 모임 ID |
| title | String | 모임 이름 |
| balance | Long | 공용 계좌 잔액 캐시 |
| members | Array | 미리보기 멤버 |
| remainingMemberCount | Integer | 미리보기 제외 나머지 인원 |
| role | String | 내 역할 |

## 주요 오류 코드

| 코드 | 설명 |
|------|------|
| `MEETING_001` | 모임을 찾을 수 없음 |
| `MEETING_002` | 모임장 권한 필요 |
| `MEETING_003` | 모임 멤버가 아님 |
| `MEETING_004` | 초대 코드가 올바르지 않음 |
| `MEETING_005` | 이미 참여 중인 모임 |
| `ACCOUNT_001` | 계좌를 찾을 수 없음 |
| `ACCOUNT_002` | 본인 계좌가 아님 |
| `ACCOUNT_003` | 계좌 인증 필요 |
| `ACCOUNT_007` | 이미 다른 활성 모임에 연결된 계좌 |
