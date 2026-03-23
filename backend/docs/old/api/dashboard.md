# 대시보드 API

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/meetings/{meetingId}/dashboard` |
| 인증 | 필요 |
| Content-Type | `application/json` |

## 구현 규칙

- 대시보드는 여러 로컬 조회 결과를 조합하는 집계 API다.
- 최근 소비 2건, 최근 타임라인 2건, 이번 달 회비 현황을 함께 반환한다.

## 엔드포인트

| Method | URI | 설명 |
|--------|-----|------|
| GET | `/api/v1/meetings/{meetingId}/dashboard?memberLimit=5` | 모임 대시보드 조회 |

## 응답 규격

### meetingSummary

| 필드 | 타입 | 설명 |
|------|------|------|
| meetingName | String | 모임명 |
| balance | Long | 공용 계좌 잔액 캐시 |
| duesType | String | `REGULAR`, `IRREGULAR` |
| duesAmount | Long | 정기 회비 금액 |

### expenses

| 필드 | 타입 | 설명 |
|------|------|------|
| date | String | `MM/DD` |
| categoryName | String | 카테고리 |
| merchantName | String | 가맹점명 |
| amount | Long | 결제 금액 |

### timelines

| 필드 | 타입 | 설명 |
|------|------|------|
| postId | Long | 게시물 ID |
| title | String | 게시물 제목 |
| createdAt | String | 생성일 |
| imageUrl | String | 대표 이미지 URL |

### feeStatus

| 필드 | 타입 | 설명 |
|------|------|------|
| meetingName | String | 모임명 |
| totalMemberCount | Integer | 전체 멤버 수 |
| paidMemberCount | Integer | 이번 달 납부 완료 인원 |
| members | Array | 멤버별 상태 미리보기 |

### members 항목

| 필드 | 타입 | 설명 |
|------|------|------|
| userId | Long | 사용자 ID |
| userName | String | 이름 |
| profileImg | String | 프로필 이미지 |
| status | String | 회비 상태 |

## 주요 오류 코드

| 코드 | 설명 |
|------|------|
| `MEETING_001` | 모임을 찾을 수 없음 |
| `MEETING_003` | 모임 멤버가 아님 |
