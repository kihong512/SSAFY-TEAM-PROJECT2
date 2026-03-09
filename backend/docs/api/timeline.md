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
| 3 | POST | `/api/v1/meetings/{meetingId}/timeline/{postId}/images` | 게시물 이미지 업로드 | Y |
| 4 | PATCH | `/api/v1/meetings/{meetingId}/timeline/{postId}/publish` | 게시물 최종 발행 | Y |
| 5 | GET | `/api/v1/meetings/{meetingId}/timeline/{postId}/comments` | 게시물 댓글 조회 | Y |
| 6 | POST | `/api/v1/meetings/{meetingId}/timeline/{postId}/comments` | 댓글 작성 | Y |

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

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List<Object> | 게시물 리스트 |
| `data[].postId` | Long | 게시물 ID |
| `data[].authorName` | String | 작성자명 |
| `data[].content` | String | 본문 내용 |
| `data[].images` | List<String> | 이미지 URL 리스트 |

```json
{
  "success": true,
  "data": [
    {
      "postId": 1,
      "authorName": "김싸피",
      "content": "오늘 즐거웠습니다!",
      "images": ["https://s3.bucket/img1.jpg", "https://s3.bucket/img2.jpg"]
    }
  ],
  "message": null
}
```

---

### 2. 새 게시물 작성

**설명:** 텍스트와 위치 정보를 포함한 새 글을 작성합니다.
**인증 필요:** Y

**비즈니스 로직**
- 결제 내역과 연동된 경우 해당 거래 정보를 참조합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/meetings/{meetingId}/timeline`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `title` | String | O | 제목 |
| `content` | String | X | 내용 |
| `postDate` | String | O | 게시 날짜 |
| `latitude` | Double | X | 위도 |
| `longitude` | Double | X | 경도 |

```json
{
  "title": "오늘의 점심",
  "content": "맛있게 먹었습니다.",
  "postDate": "2024-03-09",
  "latitude": 37.5665,
  "longitude": 126.9780
}
```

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

### 3. 게시물 이미지 업로드

**설명:** 게시물에 포함될 이미지 파일들을 업로드합니다.
**인증 필요:** Y

**비즈니스 로직**
- Multipart 파일을 S3 등의 저장소에 업로드하고 URL을 반환하거나 DB에 연결합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/meetings/{meetingId}/timeline/{postId}/images`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Content-Type | `multipart/form-data` | O |

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": {
    "imageUrl": "https://s3.bucket/new_img.jpg"
  },
  "message": "이미지가 업로드되었습니다."
}
```

---

### 4. 게시물 최종 발행

**설명:** 임시 저장 상태인 게시물을 발행 상태로 변경합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `PATCH`
- **URI:** `/api/v1/meetings/{meetingId}/timeline/{postId}/publish`

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "게시물이 발행되었습니다."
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
| `data[].userName` | String | 작성자명 |
| `data[].content` | String | 댓글 내용 |

```json
{
  "success": true,
  "data": [
    {
      "userName": "이싸피",
      "content": "저도 맛있게 먹었습니다!"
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
