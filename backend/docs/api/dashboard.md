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

**설명:** 홈 화면(대시보드) 표시를 위해 여러 도메인의 요약 정보를 한 번에 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- 해당 모임의 기본 정보(잔액)를 가져옵니다.
- 이번 달 회비 납부 현황 상위 5명을 추출합니다.
- 최근 소비 내력 2건을 추출합니다.
- 최근 타임라인 게시글 2건(이미지 포함)을 추출합니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings/{meetingId}/dashboard`

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | Object | 대시보드 데이터 전체 |
| `data.meetingSummary` | Object | 모임 정보 |
| `data.meetingSummary.meetingName` | String | 모임 이름 |
| `data.meetingSummary.accountNo` | String | 모임 계좌 번호 |
| `data.meetingSummary.balance` | Long | 모임 잔액 |
| `data.feeStatus` | List | 이번 달 납부 현황 (상위 5명) |
| `data.expenses` | List | 최근 소비 내역 (최근 2건) |
| `data.timelines` | List | 최근 타임라인 (최근 2건) |

```json
{
  "success": true,
  "data": {
    "meetingSummary": {
      "meetingName": "한강 나들이 모임",
      "account": "3333-01-5399731",
      "balance": 284500,
      "monthlyFee": 50000
    },
    "feeStatus": [
      { "userName": "김하은", "status": "COMPLETED" },
      { "userName": "박준서", "status": "COMPLETED" },
      { "userName": "최민호", "status": "PENDING" }
    ],
    "expenses": [
      { "date": "04/20", "storeName": "카페 버블", "amount": 24500 },
      { "date": "04/19", "storeName": "면의열", "amount": 18200 }
    ],
    "timelines": [
      { "id": 101, "date": "4/19", "title": "만원 챌린지", "imageUrl": "..." },
      { "id": 102, "date": "4/18", "title": "카페 투어", "imageUrl": "..." }
    ]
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
