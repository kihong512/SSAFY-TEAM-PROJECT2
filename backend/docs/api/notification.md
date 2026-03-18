# 알림 API

## 개요

| 항목 | 내용 |
|------|------|
| Base URL | `/api/v1/notifications` |
| 인증 | 필요 |
| Content-Type | `application/json` |

## 구현 규칙

- 알림은 현재 DB 적재까지만 구현한다.
- 외부 푸시 발송은 포함하지 않는다.
- 각 알림은 `targetUrl`을 가진다.

## 엔드포인트 목록

| Method | URI | 설명 |
|--------|-----|------|
| GET | `/api/v1/notifications` | 내 알림 목록 |
| PATCH | `/api/v1/notifications/{notificationId}/read` | 단건 읽음 처리 |
| PATCH | `/api/v1/notifications/read-all` | 전체 읽음 처리 |

## 응답 규격

| 필드 | 타입 | 설명 |
|------|------|------|
| notificationId | Long | 알림 ID |
| type | String | 알림 타입 |
| title | String | 제목 |
| body | String | 본문 |
| isRead | Boolean | 읽음 여부 |
| targetUrl | String | 이동 경로 |
| createdAt | String | 생성 시각 |

### 읽음 처리 성공 예시

```json
{
  "success": true,
  "data": null,
  "message": "알림이 읽음 처리되었습니다."
}
```

## 주요 오류 코드

| 코드 | 설명 |
|------|------|
| `NOTI_001` | 알림을 찾을 수 없음 |
| `AUTH_001` | 인증 필요 |
