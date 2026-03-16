# AGENTS.md

이 문서는 본 저장소에서 AI 코딩 에이전트가 작업할 때 반드시 따라야 할 아키텍처 및 개발 규칙을 정의한다.

본 프로젝트는 단순 CRUD 구현이 아닌,
**외부 API 위임 아키텍처 + 트랜잭션 경계 분리 + 이벤트 기반 후처리 + 데이터 정합성 보장**을 목표로 한다.

---

# 1. 프로젝트 개요

소비를 추억으로 남기는 모임통장 서비스.
SSAFY 금융 Open API를 기반으로 계좌/카드/이체 기능을 구현하고,
타임라인(소비 기록 + 사진 + 지도)으로 모임의 추억을 기록하는 것이 핵심.

- Java 17
- Spring Boot 3.x
- Gradle 기반
- MySQL 8
- Redis (토큰 저장, 인증코드 캐싱, 분산 락)
- OAuth2 (카카오/구글) + JWT 인증
- AWS EC2 로컬 이미지 저장, 업로드
- REST API 서버

---

# 2. 핵심 아키텍처 원칙 (절대 위반 금지)

## 2.1 SSAFY API가 Source of Truth

```
SSAFY Open API = 원본 (금융 로직 담당)
내 DB = 미러 (조회 성능 + 부가 기능용 캐시)
```

- 잔액 체크, 이체 가부 판단, 카드 결제 승인 등 금융 비즈니스 로직은 SSAFY API에 위임한다.
- 내 DB의 `account_balance`는 캐시값이다. 이 값으로 이체 가부를 판단하지 않는다.
- 내 Backend에서 금융 검증 로직을 직접 구현하지 않는다.

### 데이터 흐름 원칙

```
[요청] → SSAFY API 호출 → 성공 시 → 내 DB에 결과 저장
                        → 실패 시 → 내 DB에 아무것도 쓰지 않음 (정합성 OK)
```

## 2.2 트랜잭션 경계 분리 (절대 위반 금지)

**@Transactional 안에서 외부 HTTP 호출을 절대 하지 않는다.**

위반 시 발생하는 문제:
- SSAFY API 응답 대기(1~2초) 동안 DB 커넥션 점유
- 커넥션 풀 고갈 → 서비스 전체 장애
- SSAFY 성공 + 로컬 롤백 시 데이터 불일치

올바른 패턴:

```java
// 1단계: 트랜잭션 밖에서 외부 API 호출
public TransferResponse transfer(TransferRequest req) {
    SsafyResponse ssafyResult = ssafyApiClient.transfer(req);

    // 2단계: 성공 시 로컬 DB만 트랜잭션으로 감싸기
    try {
        return transactionService.saveTransferResult(ssafyResult, req);
    } catch (Exception e) {
        failedTransactionRepository.save(
            new FailedTransaction(ssafyResult, req, e.getMessage()));
        throw e;
    }
}

// 로컬 DB 저장만 트랜잭션
@Transactional
public TransferResponse saveTransferResult(SsafyResponse result, TransferRequest req) {
    // 로컬 DB 저장 로직만
}
```

## 2.3 동시성 제어 (절대 위반 금지)

### 비관적 락 사용 금지

```
금지: @Lock(LockModeType.PESSIMISTIC_WRITE)
```

비관적 락을 사용하면 SSAFY API 호출 동안 락을 잡고 있어 직렬화 + 데드락 위험이 발생한다.

### 이중 요청 방지: WHERE 조건 UPDATE 패턴

```java
// 원자적 상태 전이로 이중 요청 차단
@Modifying
@Query("UPDATE MemberFee f SET f.status = 'PROCESSING' " +
       "WHERE f.memberFeeId = :id AND f.status = 'PENDING'")
int markAsProcessing(@Param("id") Long memberFeeId);
```

```java
// 사용 예시
public PayResponse payFee(Long feeId, Long accountId) {
    int updated = memberFeeRepository.markAsProcessing(feeId);
    if (updated == 0) {
        throw new BusinessException("이미 처리 중이거나 납부 완료");
    }

    try {
        SsafyResponse result = ssafyApiClient.transfer(...);
        return transactionService.completePay(feeId, result);
    } catch (Exception e) {
        memberFeeRepository.markAsPending(feeId);  // 실패 시 원복
        throw e;
    }
}
```

적용 대상:
- 회비 납부 (PENDING → PROCESSING → PAID)
- 카드 결제 (이중 결제 방지)
- 초대 승인/거절 (이중 처리 방지)

### 잔액 불일치 허용

- `account_balance`는 캐시이므로 일시적 불일치 허용
- 30분 잔액 동기화 스케줄러가 보정
- 실시간 정확성이 필요한 화면에서는 SSAFY 잔액 조회 API 직접 호출

## 2.4 실패 복구 전략

### failed_transaction 테이블

SSAFY는 성공했는데 로컬 DB 저장이 실패한 경우를 기록한다.
스케줄러가 주기적으로 이 테이블을 확인하여 재처리한다.

### 타임아웃 (응답 불확실) 처리

```java
catch (SocketTimeoutException e) {
    pendingTransactionRepository.save(
        new PendingTransaction(req, "TIMEOUT", LocalDateTime.now()));
    throw new BusinessException("처리 중입니다. 잠시 후 확인해주세요.");
}
```

---

# 3. 패키지 구조 규칙

## 3.1 최상위 구조

```
src/main/java/com/backend/
├── global/
└── domain/
```

## 3.2 domain 구조

각 도메인은 독립 패키지로 구성한다.

```
domain/
├── auth/
│   ├── controller/
│   ├── dto/
│   ├── service/
│
├── user/
│   ├── controller/
│   ├── dto/
│   ├── entity/
│   ├── repository/
│   ├── service/
│
├── meeting/
│   ├── controller/
│   ├── dto/
│   ├── entity/          # Meeting, MeetingMember
│   ├── repository/
│   ├── service/
│
├── account/
│   ├── controller/
│   ├── dto/
│   ├── entity/          # Account, AccountTransaction, AccountProduct
│   ├── repository/
│   ├── service/
│
├── card/
│   ├── controller/
│   ├── dto/
│   ├── entity/          # UserCard, CardProduct, CardPayment
│   ├── repository/
│   ├── service/
│
├── fee/
│   ├── controller/
│   ├── dto/
│   ├── entity/          # FeeEvent, MemberFee
│   ├── repository/
│   ├── service/
│
├── timeline/
│   ├── controller/
│   ├── dto/
│   ├── entity/          # TimelinePost, PostImage, TimelineComment
│   ├── repository/
│   ├── service/
│
├── autotransfer/
│   ├── controller/
│   ├── dto/
│   ├── entity/
│   ├── repository/
│   ├── service/
│
├── notification/
│   ├── controller/
│   ├── dto/
│   ├── entity/
│   ├── repository/
│   ├── service/
│
└── map/
    ├── controller/
    ├── dto/
    ├── service/
```

## 3.3 global 구조

```
global/
├── exception/           # GlobalExceptionHandler, BusinessException, ErrorCode
├── response/            # ApiResponse<T>
├── config/              # SecurityConfig, RedisConfig, FileStorageConfig, AsyncConfig
├── auth/                # JwtTokenProvider, OAuth2 관련
├── scheduler/           # 자동이체, 연체이자, 잔액동기화, 정기회비 스케줄러
└── ssafy/               # SSAFY API 클라이언트 (공통 Header 생성, 호출 래퍼)
```

---

# 4. 계층별 책임

## 4.1 Controller

- REST 엔드포인트 정의, DTO 변환, Service 호출만 수행
- 비즈니스 로직 작성 금지
- Repository 직접 호출 금지
- 인증 정보는 `@AuthenticationPrincipal`로 주입

```java
@PostMapping
public ApiResponse<MeetingResponse> createMeeting(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody MeetingCreateRequest request) {
    return ApiResponse.success(meetingService.create(principal.getUserId(), request));
}
```

## 4.2 Service

### 구조 규칙

- 인터페이스 + 구현체 분리
- 구현체에서 @Service 사용
- 외부 API 호출 로직과 로컬 DB 트랜잭션 로직을 분리

### SSAFY 연동 Service 패턴 (핵심)

SSAFY API를 호출하는 Service는 반드시 다음 패턴을 따른다:

```java
@Service
@RequiredArgsConstructor
public class AccountServiceImpl implements AccountService {

    private final SsafyApiClient ssafyApiClient;
    private final AccountTransactionService transactionService;  // 로컬 DB 전용

    // 이 메서드에는 @Transactional 붙이지 않는다
    @Override
    public TransferResponse transfer(Long userId, TransferRequest req) {
        // 1. SSAFY API 호출 (트랜잭션 밖)
        SsafyResponse result = ssafyApiClient.transfer(req);

        // 2. 로컬 DB 저장 (트랜잭션 안)
        try {
            return transactionService.saveTransferResult(result, req);
        } catch (Exception e) {
            // 3. 로컬 실패 → 복구 테이블 기록
            transactionService.saveFailedTransaction(result, req, e);
            throw e;
        }
    }
}

@Service
@Transactional
public class AccountTransactionService {
    // 로컬 DB 작업만 담당하는 내부 Service
}
```

### 로컬 전용 Service

SSAFY 호출 없이 로컬 DB만 다루는 Service는 일반적인 @Transactional 사용.

```java
@Service
@Transactional(readOnly = true)
public class TimelineServiceImpl implements TimelineService {
    // 타임라인 CRUD는 로컬 DB만 사용
}
```

## 4.3 Repository

- JpaRepository 상속
- 비즈니스 로직 포함 금지
- 동시성 제어용 `@Modifying` + WHERE 조건 쿼리는 Repository에 위치

## 4.4 Entity

- Entity는 자신의 상태 전이 규칙을 내부에서 관리
- setter 금지, 의미 있는 메서드명 사용

```java
@Entity
public class MemberFee {
    public void markAsPaid(Long transactionUniqueNo) {
        if (this.status != FeeStatus.PROCESSING) {
            throw new BusinessException(ErrorCode.INVALID_FEE_STATUS);
        }
        this.status = FeeStatus.PAID;
        this.paidAt = LocalDateTime.now();
        this.transactionUniqueNo = transactionUniqueNo;
    }
}
```

```java
@Entity
public class TimelinePost {
    public void publish(String title, String content) {
        if (this.status != PostStatus.DRAFT) {
            throw new BusinessException(ErrorCode.ALREADY_PUBLISHED);
        }
        this.title = title;
        this.content = content;
        this.status = PostStatus.PUBLISHED;
    }
}
```

## 4.5 DTO

- 엔티티를 Controller 응답으로 직접 반환하지 않는다
- Request/Response DTO를 분리한다
- record 타입 권장

```java
public record MeetingCreateRequest(
    @NotBlank String title,
    String description,
    Long duesAmount,
    Integer duesDay
) {}
```

---

# 5. SSAFY API 클라이언트 규칙

## 5.1 공통 구조

```
global/ssafy/
├── SsafyApiClient.java          # 메인 클라이언트
├── SsafyHeaderGenerator.java    # 공통 Header 생성 (기관거래고유번호 등)
├── SsafyApiProperties.java      # apiKey, baseUrl 설정
├── dto/
│   ├── SsafyRequest.java
│   └── SsafyResponse.java
└── exception/
    └── SsafyApiException.java   # SSAFY 에러코드 래핑
```

## 5.2 호출 규칙

- Base URL: `https://finopenapi.ssafy.io/ssafy/api/v1`
- 모든 API는 POST 방식 (SSAFY 규격)
- 공통 Header에 `apiKey`, `userKey`, `institutionTransactionUniqueNo` 포함
- 기관거래고유번호: YYYYMMDD + HHMMSS + 6자리 난수 (20자리)

## 5.3 에러 처리

SSAFY API 에러코드를 내부 에러로 변환한다.

```java
if (!"H0000".equals(response.getHeader().getResponseCode())) {
    throw new SsafyApiException(
        response.getHeader().getResponseCode(),
        response.getHeader().getResponseMessage()
    );
}
```

---

# 6. 타임라인 도메인 규칙

## 6.1 DRAFT / PUBLISHED 상태 관리

```
카드 결제 → DRAFT 자동 생성 (가맹점명, 위치, 시간 자동 입력)
              ↓
         멤버가 제목/내용/사진 추가
              ↓
         PUBLISHED로 전환
```

- DRAFT: 결제 기반 임시작성. 제목/내용 비어있을 수 있음
- PUBLISHED: 작성 완료. 제목/내용 필수
- 수동 작성 시에는 바로 PUBLISHED로 생성
- DRAFT 게시글에는 댓글 작성 불가

## 6.2 이미지 규칙

- 게시글당 최대 10장
- Multipart 업로드 → EC2 로컬 디스크 저장 → URL을 post_image 테이블에 기록
- 이미지 추가/삭제는 게시글 수정과 별도 API

### EC2 로컬 이미지 저장 규칙

```
저장 경로: /home/ubuntu/uploads/images/{meetingId}/{postId}/
URL 접근: /api/v1/images/{meetingId}/{postId}/{filename}
```

- 업로드 시 UUID + 원본 확장자로 파일명 생성 (`UUID.jpg`)
- 허용 확장자: jpg, jpeg, png, gif, webp
- 파일 크기 제한: 10MB
- Spring의 `ResourceHttpRequestHandler`로 정적 파일 서빙
- `FileStorageConfig`에서 업로드 경로, 최대 크기, 허용 확장자 설정
- 이미지 삭제 시 로컬 파일도 함께 삭제

---

# 7. 회비 도메인 규칙

## 7.1 상태 전이

```
PENDING → PROCESSING → PAID       (정상 납부)
PENDING → PROCESSING → PENDING    (SSAFY 실패 시 원복)
```

- PROCESSING 상태는 이중 납부 방지용 중간 상태
- WHERE 조건 UPDATE로 원자적 전이 보장

## 7.2 분배 유형

- EQUAL: 총액 / 멤버수 (균등 분배)
- RANDOM: 랜덤 가중치 기반 분배 (합계 = 총액 보장)
- RESCUE: N명 면제, 나머지 균등 분배
- REGULAR: 스케줄러가 매월 1일 자동 생성

## 7.3 연체 이자

- 스케줄러(매일 01:00)가 납부기한 지난 PENDING 건에 일 이자 누적
- `interest_amount += (amount * late_interest_rate / 365 / 100)`

---

# 8. 모임 해산 규칙

- 잔액이 0원이어야만 해산 가능
- 잔액 남아있으면: "모임장 계좌로 전액 이체" 편의 기능 제공
- SSAFY 이체 1회로 처리 (N명 분배 로직 없음)
- 해산 시 status = CLOSED, 관련 자동이체 INACTIVE 처리

---

# 9. 알림 체계

## 9.1 발송 방식

- 카드 결제 후 타임라인 생성, 알림 발송은 `@Async` 비동기 처리
- 후처리 실패가 본 로직(결제)에 영향 주지 않도록 분리
- Spring Event 사용 권장

```java
// 카드 결제 Service
applicationEventPublisher.publishEvent(new CardPaymentCompletedEvent(payment));

// 이벤트 리스너 (비동기)
@Async
@EventListener
public void handleCardPayment(CardPaymentCompletedEvent event) {
    timelineService.createDraft(event.getPayment());     // 타임라인 초안
    notificationService.sendPhotoRequest(event);          // 사진 요청 알림
}
```

## 9.2 알림 유형

| type | 트리거 | 수신자 |
|------|--------|--------|
| MEETING_INVITE | 모임 초대 | 초대 대상 |
| MEETING_JOIN_REQUEST | 가입 요청 | OWNER |
| DUES_REQUEST | 회비 걷기 | 모임 전체 멤버 |
| DUES_PAID | 납부 완료 | OWNER |
| OVERDUE | 연체 발생 | 미납 멤버 |
| DOCK_CHOCK | 독촉 | 미납 멤버 |
| MOIM_PAID | 모임 카드 결제 | 모임 전체 멤버 |
| PHOTO_REQUEST | 결제 후 | 모임 전체 멤버 |
| AUTO_TRANSFER_SUCCESS | 자동이체 성공 | 해당 멤버 |
| AUTO_TRANSFER_FAIL | 자동이체 실패 | 해당 멤버 |
| CARD_ISSUED | 카드 발급 | 모임 전체 멤버 |

---

# 10. 스케줄러 규칙

| 스케줄러 | Cron | 역할 |
|---------|------|------|
| 자동이체 | `0 5 0 * * *` | transfer_day 일치하는 ACTIVE 건 이체. 실패 시 최대 3회 재시도 |
| 연체 이자 | `0 0 1 * * *` | 납부기한 지난 PENDING member_fee에 이자 누적 |
| 잔액 동기화 | `0 */30 * * * *` | ACTIVE 모임 계좌 잔액을 SSAFY API와 동기화 |
| 정기 회비 | `0 0 0 1 * *` | dues_day 설정된 모임에 REGULAR fee_event 생성 |
| 초대 만료 | `0 0 0 * * *` | 만료된 PENDING 초대를 EXPIRED로 변경 |
| 실패 복구 | `0 */10 * * * *` | failed_transaction 테이블의 미처리 건 재시도 |

---

# 11. 전역 응답/에러 형식 (공통 응답)

모든 API는 `ApiResponse<T>` 래퍼로 통일한다.

## 11.1 성공 응답

```json
{
  "success": true,
  "data": { ... }
}
```

```java
@Getter
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class ApiResponse<T> {
    private final boolean success;
    private final T data;
    private final ErrorDetail error;

    public static <T> ApiResponse<T> success(T data) {
        return new ApiResponse<>(true, data, null);
    }

    public static ApiResponse<?> error(ErrorCode code) {
        return new ApiResponse<>(false, null, new ErrorDetail(code));
    }

    public static ApiResponse<?> error(ErrorCode code, String details) {
        return new ApiResponse<>(false, null, new ErrorDetail(code, details));
    }
}
```

## 11.2 에러 응답

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "INSUFFICIENT_BALANCE",
    "message": "잔액이 부족합니다",
    "details": "현재 잔액: 30,000원, 요청 금액: 50,000원"
  }
}
```

```java
@Getter
public class ErrorDetail {
    private final String code;
    private final String message;
    private final String details;

    public ErrorDetail(ErrorCode errorCode) {
        this.code = errorCode.name();
        this.message = errorCode.getMessage();
        this.details = null;
    }

    public ErrorDetail(ErrorCode errorCode, String details) {
        this.code = errorCode.name();
        this.message = errorCode.getMessage();
        this.details = details;
    }
}
```

## 11.3 Controller 사용 예시

```java
// 성공
@GetMapping("/{id}")
public ApiResponse<MeetingResponse> getMeeting(@PathVariable Long id) {
    return ApiResponse.success(meetingService.findById(id));
}

// 에러 (GlobalExceptionHandler에서 자동 처리)
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResponse<?>> handleBusinessException(BusinessException e) {
        return ResponseEntity
            .status(e.getErrorCode().getHttpStatus())
            .body(ApiResponse.error(e.getErrorCode(), e.getDetails()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<?>> handleValidation(MethodArgumentNotValidException e) {
        String details = e.getBindingResult().getFieldErrors().stream()
            .map(f -> f.getField() + ": " + f.getDefaultMessage())
            .collect(Collectors.joining(", "));
        return ResponseEntity
            .badRequest()
            .body(ApiResponse.error(ErrorCode.INVALID_INPUT, details));
    }
}
```

## 11.4 ErrorCode Enum

```java
@Getter
@RequiredArgsConstructor
public enum ErrorCode {
    // 공통
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "잘못된 입력입니다"),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "인증이 필요합니다"),
    FORBIDDEN(HttpStatus.FORBIDDEN, "권한이 없습니다"),

    // 계좌
    ACCOUNT_NOT_FOUND(HttpStatus.NOT_FOUND, "계좌를 찾을 수 없습니다"),
    INSUFFICIENT_BALANCE(HttpStatus.BAD_REQUEST, "잔액이 부족합니다"),
    TRANSFER_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "이체 한도를 초과했습니다"),

    // 회비
    ALREADY_PAID(HttpStatus.CONFLICT, "이미 납부 완료된 회비입니다"),
    INVALID_FEE_STATUS(HttpStatus.BAD_REQUEST, "유효하지 않은 회비 상태입니다"),
    FEE_ALREADY_PROCESSING(HttpStatus.CONFLICT, "이미 처리 중인 회비입니다"),

    // 타임라인
    ALREADY_PUBLISHED(HttpStatus.CONFLICT, "이미 작성 완료된 게시글입니다"),
    IMAGE_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "이미지는 최대 10장까지 가능합니다"),
    DRAFT_COMMENT_NOT_ALLOWED(HttpStatus.BAD_REQUEST, "임시작성 게시글에는 댓글 불가"),

    // 이미지
    INVALID_FILE_EXTENSION(HttpStatus.BAD_REQUEST, "허용되지 않는 파일 확장자입니다"),
    FILE_SIZE_EXCEEDED(HttpStatus.BAD_REQUEST, "파일 크기가 제한을 초과했습니다"),
    FILE_UPLOAD_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "파일 업로드에 실패했습니다"),
    FILE_NOT_FOUND(HttpStatus.NOT_FOUND, "파일을 찾을 수 없습니다"),

    // 모임
    MEETING_NOT_FOUND(HttpStatus.NOT_FOUND, "모임을 찾을 수 없습니다"),
    NOT_MEETING_OWNER(HttpStatus.FORBIDDEN, "모임장만 가능한 작업입니다"),
    MEETING_HAS_BALANCE(HttpStatus.BAD_REQUEST, "잔액이 남아있어 해산할 수 없습니다"),

    // SSAFY
    SSAFY_API_ERROR(HttpStatus.BAD_GATEWAY, "금융 API 오류가 발생했습니다"),
    SSAFY_TIMEOUT(HttpStatus.GATEWAY_TIMEOUT, "금융 API 응답 시간 초과");

    private final HttpStatus httpStatus;
    private final String message;
}
```

---

# 12. REST API 컨벤션

- 기본 경로: `/api/v1/`
- 리소스는 복수형: `/api/v1/meetings`, `/api/v1/accounts`
- 중첩 리소스: `/api/v1/meetings/{meetingId}/timeline/{postId}/comments`
- 상태 변경 액션: `/api/v1/.../fees/{feeEventId}/pay`, `.../publish`, `.../remind`
- 페이징: `?page=0&size=20` (Spring Pageable 사용)
- 필터: Query Parameter (`?startDate=&endDate=&type=`)

---

# 13. 빌드 & 테스트

```bash
# 빌드
./gradlew build

# 테스트
./gradlew test

# 특정 테스트 실행
./gradlew test --tests "com.moim.domain.fee.*"
```

- SSAFY API 테스트 시 `application-test.yml`의 apiKey 사용
- 외부 API 의존 테스트는 Mock 처리 (SsafyApiClient를 @MockBean)

---

# 14. 하지 말 것 (DO NOT)

1. **@Transactional 안에서 외부 HTTP 호출하지 말 것**
2. **account_balance로 이체 가부를 판단하지 말 것** (SSAFY가 처리)
3. **비관적 락(@Lock(PESSIMISTIC_WRITE)) 사용하지 말 것**
4. **Entity를 Controller 응답으로 직접 반환하지 말 것**
5. **Controller에서 Repository 직접 호출하지 말 것**
6. **setter 사용하지 말 것** (Entity 상태 전이는 의미 있는 메서드로)
7. **timeline_post의 DRAFT/PUBLISHED 구분을 무시하지 말 것**
8. **DRAFT 게시글에 댓글을 허용하지 말 것**
9. **모임 해산 시 잔액 체크 없이 CLOSED 처리하지 말 것**
10. **후처리(알림, 타임라인 초안)를 동기로 처리하지 말 것** (@Async 사용)
11. **Service에서 비즈니스 규칙을 직접 구현하지 말 것** (Entity 내부에 위치)
12. **SSAFY API 에러코드를 그대로 클라이언트에 노출하지 말 것** (내부 ErrorCode로 변환)