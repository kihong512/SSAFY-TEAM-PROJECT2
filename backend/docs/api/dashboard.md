# 대시보드/홈(Dashboard) API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 `{중괄호}` 항목을 실제 값으로 교체하여 작성하세요.

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/meetings/{meetingId}/dashboard` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | GET | `/api/v1/meetings/{meetingId}/dashboard` | 대시보드 요약 데이터 조회 | Y |

---

## API 상세

---

### 1. 대시보드 요약 데이터 조회

**설명:** 모임 상세 페이지(대시보드) 표시를 위해 여러 도메인의 요약 정보를 한 번에 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- 해당 모임의 기본 정보(이름, 잔액, 정기 입금 여부 및 회비 금액)를 가져옵니다.
- 최근 소비 내역 2건(카테고리, 가맹점명, 금액)을 추출합니다.
- 최근 타임라인 게시글 2건(대표 이미지 1장, 작성일, 제목)을 추출합니다.
- 이번 달 회비 납부 현황을 `memberLimit`만큼 추출하고 전체 인원·납부 인원을 집계합니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings/{meetingId}/dashboard`

**Query Parameters**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `memberLimit` | Integer | X | 납부 현황에 보여질 멤버 수 (기본값: 5) |

**요청 예시**

```
GET /api/v1/meetings/1/dashboard?memberLimit=5
```

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | Object | 대시보드 데이터 전체 |
| `data.meetingSummary` | Object | 모임 정보 |
| `data.meetingSummary.meetingName` | String | 모임 이름 |
| `data.meetingSummary.balance` | Long | 모임 잔액 |
| `data.meetingSummary.duesType` | String | 입금 유형 (`REGULAR`: 정기, `IRREGULAR`: 비정기) |
| `data.meetingSummary.duesAmount` | Long | 정기 회비 금액 (`REGULAR`일 때만 유효, `IRREGULAR`이면 `null`) |
| `data.expenses` | List&lt;Object&gt; | 최근 소비 내역 (최근 2건) |
| `data.expenses[].date` | String | 거래 날짜 |
| `data.expenses[].categoryName` | String | 카테고리 (카드 결제 연결 시) |
| `data.expenses[].merchantName` | String | 사용 위치 (결제 이름) |
| `data.expenses[].amount` | Long | 금액 |
| `data.timelines` | List&lt;Object&gt; | 최근 타임라인 (최근 2건) |
| `data.timelines[].postId` | Long | 게시물 ID |
| `data.timelines[].title` | String | 게시물 제목 |
| `data.timelines[].createdAt` | String | 작성 날짜 |
| `data.timelines[].imageUrl` | String | 대표 이미지 URL (상위 1장, nullable) |
| `data.feeStatus` | Object | 이번 달 납부 현황 |
| `data.feeStatus.meetingName` | String | 모임 이름 |
| `data.feeStatus.totalMemberCount` | Integer | 총 모임 인원 |
| `data.feeStatus.paidMemberCount` | Integer | 납부 완료 인원 |
| `data.feeStatus.members` | List&lt;Object&gt; | 납부 현황 멤버 리스트 (`memberLimit`만큼) |
| `data.feeStatus.members[].userId` | Long | 사용자 ID |
| `data.feeStatus.members[].userName` | String | 멤버 이름 |
| `data.feeStatus.members[].profileImg` | String | 프로필 이미지 URL |
| `data.feeStatus.members[].status` | String | 납부 상태 (`PENDING`/`PAID`) |

```json
{
  "success": true,
  "data": {
    "meetingSummary": {
      "meetingName": "한강 나들이 모임",
      "balance": 284500,
      "duesType": "REGULAR",
      "duesAmount": 50000
    },
    "expenses": [
      { "date": "04/20", "categoryName": "카페", "merchantName": "카페 버블", "amount": 24500 },
      { "date": "04/19", "categoryName": "음식점", "merchantName": "면의열", "amount": 18200 }
    ],
    "timelines": [
      { "postId": 101, "title": "만원 챌린지", "createdAt": "2024-04-19", "imageUrl": "https://..." },
      { "postId": 102, "title": "카페 투어", "createdAt": "2024-04-18", "imageUrl": "https://..." }
    ],
    "feeStatus": {
      "meetingName": "한강 나들이 모임",
      "totalMemberCount": 8,
      "paidMemberCount": 5,
      "members": [
        { "userId": 1, "userName": "김하은", "profileImg": "https://...", "status": "PAID" },
        { "userId": 2, "userName": "박준서", "profileImg": "https://...", "status": "PAID" },
        { "userId": 3, "userName": "최민호", "profileImg": "https://...", "status": "PENDING" }
      ]
    }
  },
  "message": null
}
```

---

## 4. 비즈니스 로직 및 구현 상세
1. **Aggregator 패턴**: 서버에서 여러 서비스(MeetingService, FeeService 등)를 호출하여 응답을 조립합니다.
2. **성능**: 대시보드 데이터는 실시간성이 아주 높지 않아도 된다면, Redis 등을 활용해 짧은 시간(예: 1분) 동안 캐싱하여 부하를 줄일 수 있습니다.

## 5. 예외 및 에러 처리
| 에러 코드 | HTTP 상태 | 메시지 | 발생 상황 |
| :--- | :--- | :--- | :--- |
| DASH_001 | 404 | 모임 정보를 찾을 수 없습니다. | 존재하지 않는 meetingId |
| DASH_002 | 403 | 모임 멤버가 아닙니다. | 권한 없는 사용자의 접근 |
