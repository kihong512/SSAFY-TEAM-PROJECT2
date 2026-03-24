# AGENTS.md

이 문서는 `backend` 작업 시 반드시 지켜야 하는 구현 원칙을 정리한 기준 문서다.

## 1. 핵심 원칙

### 1.1 SSAFY API가 금융 정합성의 기준이다

- 계좌 인증, 이체, 카드 결제, 카드 취소, 잔액 조회 같은 금융 판단은 SSAFY API 결과를 우선한다.
- 로컬 DB는 조회 성능과 부가 기능을 위한 미러 저장소다.
- READ는 로컬 DB를 사용하고, CUD는 SSAFY 선호출 후 로컬에 반영한다.

### 1.2 외부 호출과 로컬 트랜잭션을 분리한다

- `@Transactional` 안에서 SSAFY HTTP 호출을 하지 않는다.
- SSAFY 호출은 트랜잭션 밖에서 수행하고, 성공 결과를 로컬 DB에 저장하는 작업만 별도 트랜잭션으로 감싼다.
- SSAFY는 성공했지만 로컬 저장이 실패하면 `failed_transaction`에 기록해 복구 스케줄러가 재시도한다.
- SSAFY 응답 타임아웃처럼 결과가 불명확하면 `pending_transaction`에 기록하고 이후 거래내역 조회로 해소한다.

### 1.3 동시성은 조건부 상태 전이로 제어한다

- 비관적 락은 사용하지 않는다.
- 회비 납부 같은 중복 처리 방지는 `PENDING -> PROCESSING -> PAID` 상태 전이와 조건부 `update`로 제어한다.

## 2. 공통 규약

### 2.1 응답 형식

모든 API는 아래 형식을 사용한다.

```json
{
  "success": true,
  "data": {},
  "error": null,
  "message": "처리 메시지"
}
```

- `message`는 선택값이다.
- 실패 시 `data`는 `null`, `error.code / error.message / error.details`를 사용한다.

### 2.2 인증과 권한

- 신규 도메인 API는 기본적으로 인증이 필요하다.
- 모임 역할은 `OWNER`, `MEMBER`만 사용한다.
- 모임 관리 API는 `OWNER`만 호출할 수 있다.

### 2.3 한국어 규칙

- 주석, 로그, 예외 상세 메시지는 한국어로 작성한다.
- 인코딩은 UTF-8 기준으로 유지한다.

## 3. 도메인별 결정사항

### 3.1 Meeting

- 모임 생성과 수정 요청에는 `meetingAccountId`가 필수다.
- 공용 계좌는 활성 모임 하나에만 연결할 수 있다.
- 모임 삭제는 soft delete이며, 삭제 시 공용 계좌 연결을 해제한다.

### 3.2 Timeline

- 카드 결제가 모임 결제인 경우 타임라인 `DRAFT`가 비동기로 생성된다.
- `DRAFT`는 댓글 작성이 불가하다.
- `PATCH /timeline/{postId}`에 제목과 내용을 채우면 `DRAFT`가 `PUBLISHED`로 전환된다.
- 게시물 작성과 수정은 `multipart/form-data`를 사용한다.
- 이미지 업로드는 최대 10장이며, 수정 시 `images` 필드를 포함하면 전체 이미지 목록을 교체한다.

### 3.3 Fee

- `FeeEvent`와 `MemberFee` 상태를 분리한다.
- `MemberFee`는 `PENDING`, `PROCESSING`, `PAID`를 사용한다.
- 공개 응답에서는 `PAID`를 `COMPLETED`로 변환해 내려준다.

### 3.4 Notification

- 알림은 현재 DB 저장까지만 구현한다.
- 외부 푸시나 FCM 발송은 이번 범위에 포함하지 않는다.
- 알림에는 `targetUrl`을 저장한다.

### 3.5 Auto Transfer

- 자동이체는 `meetingId` 기반 목적지와 직접 입력 목적지를 모두 지원한다.
- 출금 계좌는 사용자의 최신 활성 인증 계좌를 기본값으로 사용한다.

## 4. 비동기와 스케줄러

- 카드 결제 후 타임라인 초안 생성과 알림 적재는 `@Async` 이벤트로 처리한다.
- 스케줄러는 다음 작업을 담당한다.
- 자동이체 실행
- 회비 연체 이자 반영
- 계좌 잔액 동기화
- 실패 거래 재처리

## 5. 테스트 원칙

- `application-test.properties` 기반 H2 환경에서 테스트가 동작해야 한다.
- 테스트에서는 SSAFY 실호출 대신 mock 또는 더미 설정을 사용한다.
- 최소 검증 대상은 다음과 같다.
- 엔티티 상태 전이
- 애플리케이션 컨텍스트 기동
- 공통 응답 형식

## 6. 금지 사항

- `@Transactional` 내부에서 SSAFY API 호출
- `account_balance`만 보고 금융 가능 여부 판단
- `@Lock(PESSIMISTIC_WRITE)` 사용
- Controller에서 Repository 직접 호출
- Entity setter 남용
- DRAFT 게시물 댓글 허용
- 동기 방식 후처리로 카드 결제 응답 지연 유발
