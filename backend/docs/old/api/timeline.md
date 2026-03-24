# 타임라인 API

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/meetings/{meetingId}/timeline` |
| 인증 | 필요 |
| Content-Type | `multipart/form-data`, `application/json` |

## 구현 규칙

- 게시물 생성과 수정은 `multipart/form-data`를 사용한다.
- `images` 필드는 다중 업로드를 지원하며 최대 10장이다.
- 수정 요청에 `images` 필드가 포함되면 전체 이미지 목록을 교체한다.
- 모임 카드 결제 후 비동기로 `DRAFT` 게시물이 생성된다.
- `PATCH /{postId}`로 제목과 내용을 채우면 `DRAFT`가 `PUBLISHED`로 전환된다.
- `DRAFT` 게시물에는 댓글을 작성할 수 없다.

## 엔드포인트 목록

| Method | URI | 설명 |
|--------|-----|------|
| GET | `/api/v1/meetings/{meetingId}/timeline` | 게시물 목록 조회 |
| POST | `/api/v1/meetings/{meetingId}/timeline` | 게시물 작성 |
| PATCH | `/api/v1/meetings/{meetingId}/timeline/{postId}` | 게시물 수정 또는 DRAFT 발행 |
| DELETE | `/api/v1/meetings/{meetingId}/timeline/{postId}` | 게시물 삭제 |
| GET | `/api/v1/meetings/{meetingId}/timeline/{postId}/comments` | 댓글 목록 조회 |
| POST | `/api/v1/meetings/{meetingId}/timeline/{postId}/comments` | 댓글 작성 |
| PATCH | `/api/v1/meetings/{meetingId}/timeline/{postId}/comments/{commentId}` | 댓글 수정 |
| DELETE | `/api/v1/meetings/{meetingId}/timeline/{postId}/comments/{commentId}` | 댓글 삭제 |

## 게시물 Form 필드

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| title | String | Y | 제목 |
| roadAddress | String | Y | 도로명 주소 |
| date | String | Y | `YYYY-MM-DD` |
| time | String | Y | `HH:mm:ss` |
| content | String | N | 내용 |
| spentAmount | Long | N | 지출 금액 |
| latitude | Double | N | 위도 |
| longitude | Double | N | 경도 |
| address | String | N | 상세 주소 |
| hashtags | Array<String> | N | 해시태그, `#`는 자동 보정 |
| images | Array<File> | N | 이미지 파일 |

## 목록 조회 쿼리

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| startDate | String | N | 시작일, `YYYY-MM-DD` |
| endDate | String | N | 종료일, `YYYY-MM-DD` |
| hashtag | Array<String> | N | 해시태그 다중 필터 |

## 응답 규격

### 게시물 항목

| 필드 | 타입 | 설명 |
|------|------|------|
| postId | Long | 게시물 ID |
| title | String | 제목 |
| status | String | `DRAFT`, `PUBLISHED` |
| createdAt | String | 생성 시각 |
| hashtags | Array<String> | 해시태그 |
| roadAddress | String | 도로명 주소 |
| content | String | 내용 |
| spentAmount | Long | 지출 금액 |
| images | Array<String> | 이미지 URL |
| comments | Array | 댓글 목록 |

### 댓글 항목

| 필드 | 타입 | 설명 |
|------|------|------|
| userId | Long | 작성자 ID |
| authorName | String | 작성자 이름 |
| content | String | 댓글 내용 |
| createdAt | String | 작성 시각 |

## 댓글 요청 바디

```json
{
  "content": "좋은 장소네요."
}
```

## 주요 오류 코드

| 코드 | 설명 |
|------|------|
| `TIMELINE_001` | 게시물을 찾을 수 없음 |
| `TIMELINE_002` | 댓글을 찾을 수 없음 |
| `TIMELINE_003` | 이미 발행된 게시물 |
| `TIMELINE_004` | 이미지 수 제한 초과 |
| `TIMELINE_005` | DRAFT 게시물 댓글 불가 |
| `FILE_001` | 허용되지 않는 확장자 |
| `FILE_002` | 파일 크기 초과 |
| `FILE_003` | 파일 저장 실패 |
