# {도메인명} API

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/{resource}` |
| 인증 | JWT 또는 세션 기반 인증 필요 |
| 기본 Content-Type | `application/json` |
| 예외 Content-Type | 파일 업로드 API는 `multipart/form-data` |

## 공통 응답

### 성공

```json
{
  "success": true,
  "data": {},
  "message": "선택 메시지"
}
```

### 실패

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "MEETING_001",
    "message": "모임을 찾을 수 없습니다.",
    "details": "meetingId=1"
  },
  "message": null
}
```

## 엔드포인트 목록

| Method | URI | 설명 | 인증 |
|--------|-----|------|------|
| GET | `/api/v1/{resource}` | 목록 조회 | Y |
| POST | `/api/v1/{resource}` | 생성 | Y |
| PATCH | `/api/v1/{resource}/{id}` | 수정 | Y |
| DELETE | `/api/v1/{resource}/{id}` | 삭제 | Y |

## 요청 작성 규칙

- 경로 변수와 쿼리 파라미터 이름은 실제 코드와 동일하게 적는다.
- 요청 DTO는 필수값과 선택값을 구분한다.
- 파일 업로드 API는 `multipart/form-data` 기준으로 form field 이름까지 적는다.

## 응답 작성 규칙

- `data` 내부 구조를 실제 DTO 기준으로 적는다.
- `message`가 존재하는 엔드포인트는 예시를 함께 적는다.
- 리스트 응답은 배열 요소 스키마를 먼저 설명한다.

## 오류 코드 작성 규칙

- 공통 오류와 도메인 오류를 분리한다.
- 실제 `ErrorCode` enum에 존재하는 코드만 적는다.
- 권한 오류가 있으면 `UNAUTHORIZED`, `FORBIDDEN`을 함께 명시한다.
