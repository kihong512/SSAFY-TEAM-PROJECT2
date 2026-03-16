# 타임라인(Timeline) API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 `{중괄호}` 항목을 실제 값으로 교체하여 작성하세요.

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/meetings/{meetingId}/timeline` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | GET | `/api/v1/meetings/{meetingId}/timeline` | 타임라인 게시물 목록 조회 | Y |
| 2 | POST | `/api/v1/meetings/{meetingId}/timeline` | 새 게시물 작성 | Y |
| 3 | PATCH | `/api/v1/meetings/{meetingId}/timeline/{postId}` | 타임라인 게시물 수정 | Y |
| 4 | DELETE | `/api/v1/meetings/{meetingId}/timeline/{postId}` | 타임라인 게시물 삭제 | Y |
| 5 | GET | `/api/v1/meetings/{meetingId}/timeline/{postId}/comments` | 게시물 댓글 조회 | Y |
| 6 | POST | `/api/v1/meetings/{meetingId}/timeline/{postId}/comments` | 댓글 작성 | Y |
| 7 | PATCH | `/api/v1/meetings/{meetingId}/timeline/{postId}/comments/{commentId}` | 댓글 수정 | Y |
| 8 | DELETE | `/api/v1/meetings/{meetingId}/timeline/{postId}/comments/{commentId}` | 댓글 삭제 | Y |

---

## API 상세

---

### 1. 타임라인 게시물 목록 조회

**설명:** 모임 내 공유된 모든 게시물을 시간순으로 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- `post` 테이블에서 해당 모임의 데이터를 가져옵니다.
- 이미지 및 댓글 수를 포함할 수 있습니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings/{meetingId}/timeline`

**Query Parameters**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `startDate` | String | X | 조회 시작 날짜 (형식: `YYYY-MM-DD`) |
| `endDate` | String | X | 조회 종료 날짜 (형식: `YYYY-MM-DD`) |
| `hashtag` | List&lt;String&gt; | X | 필터링할 해시태그 목록, 여러 개 가능 (예: `hashtag=맛집&hashtag=점심`) |

**요청 예시**

```
GET /api/v1/meetings/1/timeline?startDate=2024-07-01&endDate=2024-07-05&hashtag=맛집
```

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List<Object> | 게시물 리스트 |
| `data[].postId` | Long | 게시물 ID |
| `data[].title` | String | 타임라인 제목 |
| `data[].createdAt` | String | 타임스탬프 (ISO 8601) |
| `data[].hashtags` | List<String> | 해시태그 목록 |
| `data[].roadAddress` | String | 도로명 주소 |
| `data[].content` | String | 타임라인 내용 |
| `data[].spentAmount` | Long | 사용 금액 (원) |
| `data[].images` | List<String> | 사진 URL 목록 |
| `data[].comments` | List<Object> | 댓글 목록 |
| `data[].comments[].userId` | Long | 댓글 작성자 ID |
| `data[].comments[].authorName` | String | 댓글 작성자명 |
| `data[].comments[].content` | String | 댓글 내용 |
| `data[].comments[].createdAt` | String | 댓글 타임스탬프 (ISO 8601) |

```json
{
  "success": true,
  "data": [
    {
      "postId": 1,
      "title": "오늘의 점심",
      "createdAt": "2024-03-09T12:00:00",
      "hashtags": ["#점심", "#맛집"],
      "roadAddress": "서울특별시 강남구 테헤란로 212",
      "content": "오늘 즐거웠습니다!",
      "spentAmount": 15000,
      "images": ["https://s3.bucket/img1.jpg", "https://s3.bucket/img2.jpg"],
      "comments": [
        {
          "userId": 2,
          "authorName": "이싸피",
          "content": "저도 맛있게 먹었습니다!",
          "createdAt": "2024-03-09T13:00:00"
        }
      ]
    }
  ],
  "message": null
}
```

---

### 2. 새 게시물 작성

**설명:** 제목, 주소, 날짜, 시간, 상세내용, 사진을 포함한 새 글을 작성합니다.
**인증 필요:** Y

**비즈니스 로직**
- 결제 내역과 연동된 경우 해당 거래 정보를 참조합니다.
- 이미지 파일은 `multipart/form-data` 형식으로 함께 전송합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/meetings/{meetingId}/timeline`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Content-Type | `multipart/form-data` | O |

**Request Body (form-data)**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `title` | String | O | 제목 |
| `roadAddress` | String | O | 도로명 주소 |
| `date` | String | O | 날짜 (형식: `YYYY-MM-DD`) |
| `time` | String | O | 시간 (형식: `HH:mm`) |
| `content` | String | X | 상세 내용 |
| `images` | List<MultipartFile> | X | 사진 파일 목록 |

---

#### 응답 (Response)

**성공 응답** `201 Created`

```json
{
  "success": true,
  "data": {
    "postId": 2
  },
  "message": "게시물이 작성되었습니다."
}
```

---

### 3. 타임라인 게시물 수정

**설명:** 기존 게시물의 내용을 수정합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `PATCH`
- **URI:** `/api/v1/meetings/{meetingId}/timeline/{postId}`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Content-Type | `multipart/form-data` | O |

**Request Body (form-data)**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `title` | String | O | 제목 |
| `roadAddress` | String | O | 도로명 주소 |
| `date` | String | O | 날짜 (형식: `YYYY-MM-DD`) |
| `time` | String | O | 시간 (형식: `HH:mm`) |
| `content` | String | X | 상세 내용 |
| `images` | List<MultipartFile> | X | 사진 파일 목록 |

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "게시물이 수정되었습니다."
}
```

---

### 4. 타임라인 게시물 삭제

**설명:** 게시물을 삭제합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `DELETE`
- **URI:** `/api/v1/meetings/{meetingId}/timeline/{postId}`

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "게시물이 삭제되었습니다."
}
```

---

### 5. 게시물 댓글 조회

**설명:** 특정 게시물에 달린 댓글 목록을 조회합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings/{meetingId}/timeline/{postId}/comments`

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List<Object> | 댓글 리스트 |
| `data[].userId` | Long | 댓글 작성자 ID |
| `data[].authorName` | String | 댓글 작성자명 |
| `data[].content` | String | 댓글 내용 |
| `data[].createdAt` | String | 타임스탬프 (ISO 8601) |

```json
{
  "success": true,
  "data": [
    {
      "userId": 2,
      "authorName": "이싸피",
      "content": "저도 맛있게 먹었습니다!",
      "createdAt": "2024-03-09T13:00:00"
    }
  ],
  "message": null
}
```

---

### 6. 댓글 작성

**설명:** 게시물에 새 댓글을 남깁니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/meetings/{meetingId}/timeline/{postId}/comments`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `content` | String | O | 댓글 내용 |

```json
{
  "content": "와 부럽네요!"
}
```

---

#### 응답 (Response)

**성공 응답** `201 Created`

```json
{
  "success": true,
  "data": null,
  "message": "댓글이 등록되었습니다."
}
```

---

### 7. 댓글 수정

**설명:** 댓글 내용을 수정합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `PATCH`
- **URI:** `/api/v1/meetings/{meetingId}/timeline/{postId}/comments/{commentId}`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `content` | String | O | 수정할 댓글 내용 |

```json
{
  "content": "수정된 댓글입니다."
}
```

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "댓글이 수정되었습니다."
}
```

---

### 8. 댓글 삭제

**설명:** 댓글을 삭제합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `DELETE`
- **URI:** `/api/v1/meetings/{meetingId}/timeline/{postId}/comments/{commentId}`

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "댓글이 삭제되었습니다."
}
```

---
