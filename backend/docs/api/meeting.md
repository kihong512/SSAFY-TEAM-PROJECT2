# 모임(Meeting) API

> 이 파일은 API 문서 작성을 위한 공통 템플릿입니다.
> 각 도메인 파일에서 `{중괄호}` 항목을 실제 값으로 교체하여 작성하세요.

---

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/meetings` |
| 인증 방식 | JWT Bearer Token |
| Content-Type | `application/json` |

---

## API 목록

| No | Method | URI | 설명 | 인증 필요 |
|----|--------|-----|------|-----------|
| 1 | POST | `/api/v1/meetings` | 새 모임 생성 | Y |
| 2 | PATCH | `/api/v1/meetings/{meetingId}` | 모임 정보 수정 | Y |
| 3 | GET | `/api/v1/meetings/{meetingId}` | 모임 상세 정보 조회 | Y |
| 4 | POST | `/api/v1/meetings/join` | 초대 코드로 모임 참여 | Y |
| 5 | GET | `/api/v1/meetings` | 참여 중인 모임 목록 조회 | Y |
| 6 | DELETE | `/api/v1/meetings/{meetingId}` | 모임 삭제 (Soft Delete) | Y |
| 7 | GET | `/api/v1/meetings/{meetingId}/members` | 모임 멤버 목록 조회 | Y |

---

## API 상세

---

### 1. 새 모임 생성

**설명:** 회비 관리 및 정산을 위한 모임을 새로 생성합니다.
**인증 필요:** Y

**비즈니스 로직**
- 모임 정보를 저장하고 고유한 초대 코드를 생성합니다.
- 생성자를 해당 모임의 `LEADER` 역할로 등록합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/meetings`

**Headers**

| Key | Value | 필수 |
|-----|-------|:----:|
| Authorization | `Bearer {accessToken}` | O |
| Content-Type | `application/json` | O |

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `title` | String | O | 모임 이름 |
| `description` | String | X | 모임 설명 |
| `duesAmount` | Long | X | 정기 회비 금액 |
| `duesDay` | Integer | X | 회비 납부일 (1~31) |

```json
{
  "title": "동호회 모임",
  "description": "매주 등산하는 모임입니다.",
  "duesAmount": 30000,
  "duesDay": 15
}
```

---

#### 응답 (Response)

**성공 응답** `201 Created`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | Object | 생성된 모임 정보 |
| `data.meetingId` | Long | 모임 ID |
| `data.inviteCode` | String | 생성된 초대 코드 |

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

---

### 2. 모임 정보 수정

**설명:** 기존 모임의 이름, 설명, 회비 규칙 등을 변경합니다.
**인증 필요:** Y

**비즈니스 로직**
- 요청자가 해당 모임의 `LEADER`인지 권한을 확인합니다.
- 수정된 필드만 반영하여 업데이트합니다.

#### 요청 (Request)

- **Method:** `PATCH`
- **URI:** `/api/v1/meetings/{meetingId}`

**Path Variables**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `meetingId` | Long | O | 수정할 모임 ID |

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `title` | String | X | 수정할 모임 이름 |
| `description` | String | X | 수정할 모임 설명 |

```json
{
  "title": "변경된 등산 모임",
  "description": "매달 등산하는 모임으로 변경"
}
```

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "모임 정보가 수정되었습니다."
}
```

---

### 3. 모임 상세 정보 및 멤버 조회

**설명:** 모임의 기본 정보와 참여 중인 멤버 목록을 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- `meeting` 테이블과 `meeting_member` 테이블을 조인하여 정보를 가져옵니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings/{meetingId}`

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | Object | 상세 정보 |
| `data.title` | String | 모임 이름 |
| `data.inviteCode` | String | 초대 코드 |
| `data.members` | List<Object> | 멤버 리스트 |
| `data.members[].userName` | String | 이름 |
| `data.members[].role` | String | 역할 (LEADER/MEMBER) |

```json
{
  "success": true,
  "data": {
    "title": "동호회 모임",
    "inviteCode": "A1B2C3D4",
    "members": [
      {
        "userName": "김싸피",
        "role": "LEADER"
      },
      {
        "userName": "이싸피",
        "role": "MEMBER"
      }
    ]
  },
  "message": null
}
```

---

### 4. 초대 코드로 모임 참여

**설명:** 공유받은 초대 코드를 입력하여 해당 모임의 멤버로 가입합니다.
**인증 필요:** Y

**비즈니스 로직**
- 입력받은 초대 코드가 유효한지 확인합니다.
- 이미 가입된 사용자인지 체크 후 멤버로 추가합니다.

#### 요청 (Request)

- **Method:** `POST`
- **URI:** `/api/v1/meetings/join`

**Request Body**

| 필드 | 타입 | 필수 | 설명 |
|-----|------|:----:|------|
| `inviteCode` | String | O | 8자리 초대 코드 |

```json
{
  "inviteCode": "A1B2C3D4"
}
```

---

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": {
    "meetingId": 1
  },
  "message": "모임에 성공적으로 참여했습니다."
}
```

---

### 5. 참여 중인 모임 목록 조회

**설명:** 현재 로그인한 사용자가 참여하고 있는 전체 모임 목록을 조회합니다.
**인증 필요:** Y

**비즈니스 로직**
- 사용자가 `ACTIVE` 상태의 멤버로 참여 중인 모임 목록을 조회합니다.
- `memberLimit`만큼의 멤버 프로필을 포함하고, 나머지 인원 수를 별도로 반환합니다.

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings`

**Query Parameters**

| 파라미터 | 타입 | 필수 | 설명 |
|---------|------|:----:|------|
| `memberLimit` | Integer | X | 화면에 보여질 멤버 수 (기본값: 3) |

**요청 예시**

```
GET /api/v1/meetings?memberLimit=3
```

---

#### 응답 (Response)

**성공 응답** `200 OK`

| 필드 | 타입 | 설명 |
|-----|------|------|
| `success` | Boolean | 요청 성공 여부 (`true`) |
| `data` | List&lt;Object&gt; | 모임 리스트 |
| `data[].meetingId` | Long | 모임 ID |
| `data[].title` | String | 모임 이름 |
| `data[].balance` | Long | 모임 계좌 잔액 |
| `data[].members` | List&lt;Object&gt; | 화면에 보여질 멤버 리스트 (`memberLimit`만큼) |
| `data[].members[].userId` | Long | 멤버 사용자 ID |
| `data[].members[].userName` | String | 멤버 이름 |
| `data[].members[].profileImg` | String | 멤버 프로필 이미지 URL |
| `data[].remainingMemberCount` | Integer | 보여지는 멤버를 제외한 나머지 인원 수 |
| `data[].role` | String | 현재 사용자의 역할 (`LEADER`/`MEMBER`) |

```json
{
  "success": true,
  "data": [
    {
      "meetingId": 1,
      "title": "동호회 모임",
      "balance": 284500,
      "members": [
        { "userId": 1, "userName": "김싸피", "profileImg": "https://..." },
        { "userId": 2, "userName": "이싸피", "profileImg": "https://..." },
        { "userId": 3, "userName": "박싸피", "profileImg": "https://..." }
      ],
      "remainingMemberCount": 5,
      "role": "LEADER"
    }
  ],
  "message": null
}
```

---

### 6. 모임 삭제

**설명:** 모임을 삭제 처리합니다. (실제 삭제가 아닌 `status`를 `DELETED`로 변경하는 Soft Delete)
**인증 필요:** Y

**비즈니스 로직**
- 요청자가 해당 모임의 `LEADER`인지 확인합니다.
- 모임의 상태를 `DELETED`로 변경합니다.

#### 요청 (Request)

- **Method:** `DELETE`
- **URI:** `/api/v1/meetings/{meetingId}`

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": null,
  "message": "모임이 삭제되었습니다."
}
```

---

### 7. 모임 멤버 목록 조회

**설명:** 특정 모임에 가입된 모든 멤버의 목록을 조회합니다.
**인증 필요:** Y

#### 요청 (Request)

- **Method:** `GET`
- **URI:** `/api/v1/meetings/{meetingId}/members`

#### 응답 (Response)

**성공 응답** `200 OK`

```json
{
  "success": true,
  "data": [
    {
      "userId": 1,
      "userName": "김싸피",
      "profileImg": "https://...",
    }
  ],
  "message": null
}
```
