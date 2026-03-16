# 프로젝트 요구사항

## 1. 외부 API + 로컬 DB 동기화 아키텍처

### 1.1 문제 상황

SSAFY 금융 Open API는 CRUD를 모두 지원하지만, 다음과 같은 제약이 있다:

- **조회 성능 이슈**: 모든 조회마다 외부 API를 호출하면 응답 속도 저하 (1~2초)
- **부가 기능 제한**: 통계, 검색, 필터링 등 복잡한 쿼리는 외부 API로 처리 불가
- **가용성 의존**: SSAFY API 장애 시 서비스 전체가 불가능
- **요청 제한**: API 호출 제한(Rate Limit)이 있을 수 있음

따라서 **외부 API를 Source of Truth로 유지하면서, 로컬 DB를 조회용 캐시로 활용**하는 하이브리드 구조가 필요하다.

---

### 1.2 설계 결정

#### ✅ SSAFY API = Source of Truth (금융 로직)

```
잔액 체크, 이체 가부 판단, 카드 결제 승인 등 모든 금융 비즈니스 로직은 SSAFY API에 위임
```

**이유:**
- 금융 도메인 로직을 직접 구현하면 버그 위험이 크다
- SSAFY API가 실제 금융 시스템의 검증 로직을 담당한다고 가정
- 우리 서버는 금융 로직을 검증할 권한이 없다

**금지 사항:**
- ❌ 로컬 DB의 `account_balance`로 이체 가능 여부를 판단하지 않는다
- ❌ 우리 Backend에서 잔액 검증 로직을 직접 구현하지 않는다
- ❌ SSAFY API 호출 없이 금융 거래를 로컬 DB에만 기록하지 않는다

#### ✅ 로컬 DB = 캐시 (조회 성능 + 부가 기능)

```
SSAFY API 호출 결과를 로컬 DB에 미러링하여 빠른 조회와 통계 기능 제공
```

**용도:**
- 타임라인 조회 (거래 내역 + 사진 + 지도)
- 통계 대시보드 (월별 소비, 카테고리별 지출)
- 검색/필터링 (날짜 범위, 금액 범위, 멤버별)
- 알림 발송 (결제 완료 → 모임원 전체에게 푸시)

**허용 사항:**
- ✅ 잔액 일시적 불일치 허용 (30분 동기화 스케줄러로 보정)
- ✅ 실시간 정확성이 필요한 경우 SSAFY API 직접 호출

---

### 1.3 READ vs CUD 구분

#### 📖 READ (조회) - 로컬 DB만 사용

```
조회 요청 (거래 내역, 잔액, 통계 등)
    ↓
로컬 DB에서 조회  ← SSAFY API 호출 X (빠른 응답)
    ↓
응답 반환
```

**대상:**
- 거래 내역 조회 (`GET /api/v1/accounts/{id}/transactions`)
- 타임라인 조회 (`GET /api/v1/meetings/{id}/timeline`)
- 통계 대시보드 (`GET /api/v1/meetings/{id}/stats`)
- 회비 목록 조회 (`GET /api/v1/fees`)

**장점:**
- ✅ 빠른 응답 속도 (DB 조회만)
- ✅ SSAFY API Rate Limit 걱정 없음
- ✅ 복잡한 검색/필터링 가능

**예외:**
- 실시간 정확성이 필요한 경우 (모임 해산 시 잔액 확인) → SSAFY API 직접 호출

---

#### ✏️ CUD (생성/수정/삭제) - SSAFY API → 로컬 DB

```
[클라이언트 요청] (이체, 카드 결제, 계좌 생성 등)
       ↓
[1단계: SSAFY API 호출]  ← 트랜잭션 밖 (HTTP 호출)
       ↓
    성공?
       ├─ YES → [2단계: 로컬 DB 저장]  ← 트랜잭션 안 (DB 저장만)
       │              ↓
       │           성공?
       │              ├─ YES → 응답 반환 ✅
       │              └─ NO  → failed_transaction 저장 → 즉시 복구 시도 ⚠️
       │
       └─ NO  → 에러 응답 (로컬 DB에 아무것도 쓰지 않음) ❌
```

**대상:**
- 계좌 생성 (`POST /api/v1/accounts`)
- 이체 (`POST /api/v1/accounts/{id}/transfer`)
- 카드 결제 (`POST /api/v1/cards/{id}/pay`)
- 계좌 삭제 (`DELETE /api/v1/accounts/{id}`)

**핵심 원칙:**
- SSAFY가 실패하면 → 로컬 DB에 아무것도 쓰지 않음 (정합성 OK)
- SSAFY는 성공했는데 로컬 저장 실패 → **즉시 복구 가능하도록** `failed_transaction` 테이블에 SSAFY 응답 원본 저장

---

## 2. 트랜잭션 경계 분리 (핵심 아키텍처)

### 2.1 문제: 트랜잭션 안에서 외부 API 호출의 위험성

#### ❌ 잘못된 패턴

```java
@Transactional  // 위험!
public void transfer(TransferRequest req) {
    SsafyResponse result = ssafyApiClient.transfer(req);  // HTTP 호출 1~2초
    accountRepository.save(...);  // DB 저장
}
```

**문제점:**
1. **커넥션 풀 고갈**: SSAFY API 대기(1~2초) 동안 DB 커넥션 점유
2. **동시 처리 불가**: 커넥션 풀 10개면 10개 요청만 처리 가능 → 나머지는 대기 → 타임아웃
3. **데이터 불일치**: SSAFY 성공 + 로컬 롤백 시 외부는 변경됐는데 내부는 안 변경됨

#### ✅ 올바른 패턴

```java
// Service (트랜잭션 없음)
@Service
@RequiredArgsConstructor
public class AccountServiceImpl implements AccountService {

    private final SsafyApiClient ssafyApiClient;
    private final AccountTransactionService transactionService;

    @Override
    public TransferResponse transfer(Long userId, TransferRequest req) {
        // 1단계: 트랜잭션 밖에서 SSAFY API 호출
        SsafyResponse ssafyResult = ssafyApiClient.transfer(req);

        // 2단계: 성공 시 로컬 DB 저장 (트랜잭션 안)
        try {
            return transactionService.saveTransferResult(ssafyResult, req);
        } catch (Exception e) {
            // 3단계: 로컬 저장 실패 → 복구 테이블 기록
            transactionService.saveFailedTransaction(ssafyResult, req, e);
            throw e;
        }
    }
}

// 별도 Service (트랜잭션 담당)
@Service
@Transactional
public class AccountTransactionService {
    // 로컬 DB 저장만 담당 (빠른 작업만)
    public TransferResponse saveTransferResult(SsafyResponse result, TransferRequest req) {
        Account account = accountRepository.findById(req.getAccountId())
            .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NOT_FOUND));

        AccountTransaction tx = AccountTransaction.createFrom(result, req);
        accountTransactionRepository.save(tx);

        account.updateBalance(result.getBalance());  // 캐시 갱신

        return TransferResponse.from(tx);
    }
}
```

---

### 2.2 타임아웃 처리 (응답 불확실)

```java
try {
    SsafyResponse result = ssafyApiClient.transfer(req);
    return transactionService.saveTransferResult(result, req);

} catch (SocketTimeoutException e) {
    // SSAFY 성공 여부 불명 → pending_transaction 기록
    pendingTransactionRepository.save(
        new PendingTransaction(req, "TIMEOUT", LocalDateTime.now())
    );
    throw new BusinessException("처리 중입니다. 잠시 후 거래 내역을 확인해주세요.");
}
```

**처리 방법:**
- 스케줄러가 10분마다 `pending_transaction` 테이블 확인
- SSAFY API로 거래 결과 조회 → 성공했으면 로컬 DB 저장, 실패했으면 삭제

---

## 3. 데이터 정합성 관리

### 3.1 실패 시나리오별 대응

| 상황 | SSAFY API | 로컬 DB | 결과 | 대응 |
|------|-----------|---------|------|------|
| 정상 처리 | ✅ 성공 | ✅ 저장 | 정합성 OK | - |
| SSAFY 실패 | ❌ 실패 | 저장 안 함 | 정합성 OK | 에러 응답 반환 |
| 로컬 저장 실패 | ✅ 성공 | ❌ 실패 | **불일치 발생** | `failed_transaction` 기록 → 스케줄러 재처리 |
| 타임아웃 | ⏳ 불명 | 저장 안 함 | 불확실 | `pending_transaction` 기록 → 스케줄러 확인 |

### 3.2 복구 전략 (즉시 복구 가능)

#### A. failed_transaction 테이블

**용도**: SSAFY 성공 + 로컬 저장 실패한 거래를 **즉시 복구 가능**하도록 SSAFY 응답 원본 저장

```sql
CREATE TABLE failed_transaction (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    transaction_type VARCHAR(50) NOT NULL,  -- TRANSFER, CARD_PAYMENT, ACCOUNT_CREATE 등
    ssafy_response JSON NOT NULL,           -- SSAFY 응답 원본 (복구 시 이 데이터로 재생성)
    request_data JSON NOT NULL,             -- 요청 데이터
    error_message TEXT,                     -- 실패 사유
    retry_count INT DEFAULT 0,              -- 재시도 횟수
    status VARCHAR(20) DEFAULT 'PENDING',   -- PENDING / RESOLVED / FAILED
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

**핵심: SSAFY 응답 원본을 저장하므로 언제든 복구 가능**
- ✅ SSAFY는 이미 성공했으므로 거래는 유효함
- ✅ 로컬 DB만 다시 저장하면 복구 완료
- ✅ 관리자 수동 복구 또는 API 호출로 즉시 재시도 가능

---

#### B. 복구 방법

##### 방법 1: 즉시 재시도 (요청 시점)

```java
@Service
@RequiredArgsConstructor
public class AccountServiceImpl implements AccountService {

    private final SsafyApiClient ssafyApiClient;
    private final AccountTransactionService transactionService;
    private final FailedTransactionRepository failedTxRepository;

    @Override
    public TransferResponse transfer(Long userId, TransferRequest req) {
        // 1. SSAFY API 호출
        SsafyResponse ssafyResult = ssafyApiClient.transfer(req);

        // 2. 로컬 DB 저장 시도 (최대 3회)
        int maxRetries = 3;
        for (int i = 0; i < maxRetries; i++) {
            try {
                return transactionService.saveTransferResult(ssafyResult, req);
            } catch (Exception e) {
                log.warn("로컬 저장 실패 ({}회 재시도): {}", i + 1, e.getMessage());
                if (i == maxRetries - 1) {
                    // 3회 실패 → failed_transaction 저장
                    failedTxRepository.save(
                        FailedTransaction.builder()
                            .transactionType("TRANSFER")
                            .ssafyResponse(ssafyResult.toJson())
                            .requestData(req.toJson())
                            .errorMessage(e.getMessage())
                            .build()
                    );
                    throw new BusinessException(
                        ErrorCode.LOCAL_SAVE_FAILED,
                        "거래는 성공했으나 로컬 저장 실패. 잠시 후 자동 복구됩니다."
                    );
                }
                Thread.sleep(100);  // 100ms 대기 후 재시도
            }
        }
    }
}
```

##### 방법 2: 스케줄러 자동 복구 (백그라운드)

```java
@Scheduled(cron = "0 */10 * * * *")
public void retryFailedTransactions() {
    List<FailedTransaction> pendings = failedTransactionRepository
        .findAllByStatusAndRetryCountLessThan("PENDING", 3);

    for (FailedTransaction ft : pendings) {
        try {
            // SSAFY 응답 원본으로 로컬 DB 재구성
            transactionService.saveTransferResult(
                ft.getSsafyResponse(),
                ft.getRequestData()
            );
            ft.markAsResolved();
            log.info("복구 완료: {}", ft.getId());
        } catch (Exception e) {
            ft.incrementRetryCount();
            if (ft.getRetryCount() >= 3) {
                ft.markAsFailed();
                notificationService.alertAdmin("복구 실패", ft);
            }
        }
    }
}
```

##### 방법 3: 관리자 수동 복구 (API)

```java
@PostMapping("/admin/failed-transactions/{id}/retry")
public ApiResponse<Void> retryFailedTransaction(@PathVariable Long id) {
    FailedTransaction ft = failedTxRepository.findById(id)
        .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));

    transactionService.saveTransferResult(
        ft.getSsafyResponse(),
        ft.getRequestData()
    );
    ft.markAsResolved();

    return ApiResponse.success(null);
}
```

#### B. pending_transaction 테이블

**용도**: 타임아웃으로 SSAFY 성공 여부가 불명확한 거래

```sql
CREATE TABLE pending_transaction (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    request_data JSON NOT NULL,
    status VARCHAR(20) DEFAULT 'TIMEOUT',
    created_at TIMESTAMP DEFAULT NOW()
);
```

**스케줄러**: 10분마다 SSAFY API로 거래 결과 조회
```java
@Scheduled(cron = "0 */10 * * * *")
public void resolvePendingTransactions() {
    List<PendingTransaction> pendings = pendingTransactionRepository.findAllByStatus("TIMEOUT");

    for (PendingTransaction pt : pendings) {
        SsafyTransactionResponse result = ssafyApiClient.getTransactionHistory(pt.getAccountId());

        if (result.contains(pt.getUniqueNo())) {
            // 거래 성공 확인 → 로컬 DB 저장
            transactionService.saveTransferResult(result, pt.getRequestData());
            pt.markAsResolved();
        } else {
            // 거래 없음 → 실패로 간주
            pt.markAsFailed();
        }
    }
}
```

---

### 3.3 잔액 불일치 허용 전략

#### 캐시 잔액 vs 실시간 잔액

```
account.balance (로컬 DB) = 캐시 → 일시적 불일치 허용
SSAFY API 잔액 조회 = 실시간 정확값
```

**허용 이유:**
- 거래 후 즉시 잔액을 갱신하지만, 동시 거래나 외부 시스템 변경으로 차이 발생 가능
- 30분마다 동기화 스케줄러가 보정

**동기화 스케줄러**:
```java
@Scheduled(cron = "0 */30 * * * *")
public void syncAccountBalances() {
    List<Account> accounts = accountRepository.findAllByStatus("ACTIVE");

    for (Account account : accounts) {
        SsafyBalanceResponse balance = ssafyApiClient.getBalance(account.getAccountNo());
        account.syncBalance(balance.getBalance());
    }
}
```

**실시간 정확성이 필요한 경우**:
- 모임 해산 (잔액 0원 확인)
- 대시보드 (실시간 새로고침 버튼)
  → SSAFY API 직접 호출

---

## 4. 동시성 제어

### 4.1 이중 요청 방지: WHERE 조건 UPDATE

**비관적 락 금지 이유:**
```
@Lock(PESSIMISTIC_WRITE) 사용 시 문제점:
- SSAFY API 호출(1~2초) 동안 락 유지 → 직렬화
- 다른 요청은 대기 → 타임아웃
- 데드락 위험
```

**올바른 패턴: 원자적 상태 전이**
```java
@Modifying
@Query("UPDATE MemberFee f SET f.status = 'PROCESSING' " +
       "WHERE f.memberFeeId = :id AND f.status = 'PENDING'")
int markAsProcessing(@Param("id") Long memberFeeId);
```

**사용 예시:**
```java
public PayResponse payFee(Long feeId, Long accountId) {
    // 1. 상태 전이 (PENDING → PROCESSING)
    int updated = memberFeeRepository.markAsProcessing(feeId);
    if (updated == 0) {
        throw new BusinessException("이미 처리 중이거나 납부 완료");
    }

    // 2. SSAFY API 호출 (트랜잭션 밖)
    try {
        SsafyResponse result = ssafyApiClient.transfer(...);
        return transactionService.completePay(feeId, result);
    } catch (Exception e) {
        // 3. 실패 시 원복 (PROCESSING → PENDING)
        memberFeeRepository.markAsPending(feeId);
        throw e;
    }
}
```

**적용 대상:**
- 회비 납부 (PENDING → PROCESSING → PAID)
- 카드 결제 (이중 결제 방지)
- 초대 승인/거절 (이중 처리 방지)

---

## 5. 비동기 후처리 (@Async)

### 5.1 문제: 동기 처리의 위험성

카드 결제 후 타임라인 생성, 알림 발송을 동기로 처리하면:
- 후처리 실패 시 본 거래도 실패 처리됨
- 응답 시간 증가 (결제 2초 + 타임라인 1초 + 알림 1초 = 4초)

### 5.2 해결: Spring Event + @Async

```java
// 카드 결제 Service
@Service
@RequiredArgsConstructor
public class CardServiceImpl implements CardService {

    private final ApplicationEventPublisher eventPublisher;

    public CardPaymentResponse pay(CardPaymentRequest req) {
        // 1. SSAFY API 결제
        SsafyResponse result = ssafyApiClient.pay(req);

        // 2. 로컬 DB 저장
        CardPayment payment = transactionService.savePayment(result, req);

        // 3. 이벤트 발행 (비동기 후처리)
        eventPublisher.publishEvent(new CardPaymentCompletedEvent(payment));

        return CardPaymentResponse.from(payment);  // 빠른 응답 반환
    }
}

// 이벤트 리스너 (비동기)
@Component
@RequiredArgsConstructor
public class CardPaymentEventListener {

    private final TimelineService timelineService;
    private final NotificationService notificationService;

    @Async
    @EventListener
    public void handleCardPayment(CardPaymentCompletedEvent event) {
        try {
            // 타임라인 DRAFT 생성 (가맹점명, 위치, 시간 자동 입력)
            timelineService.createDraft(event.getPayment());

            // 알림 발송 (모임원 전체)
            notificationService.sendPhotoRequest(event);
        } catch (Exception e) {
            log.error("후처리 실패: {}", e.getMessage());
            // 후처리 실패해도 본 거래는 성공 상태 유지
        }
    }
}
```

**이점:**
- 본 거래 응답 속도 향상 (2초 → 즉시 반환)
- 후처리 실패가 본 거래에 영향 없음
- 재시도 로직 추가 가능

---

## 6. 실무 Best Practice 요약

### 6.1 외부 API + 로컬 DB 동기화 패턴

| 구분 | 책임 |
|------|------|
| **READ (조회)** | 로컬 DB에서만 조회 (빠른 응답) |
| **CUD (생성/수정/삭제)** | SSAFY API 호출 → 로컬 DB 저장 |
| **SSAFY API** | 금융 비즈니스 로직 (Source of Truth) |
| **로컬 DB** | 조회 성능, 부가 기능, 통계 (캐시) |
| **트랜잭션** | 로컬 DB 저장만 트랜잭션으로 감싸기 |
| **복구** | SSAFY 응답 원본 저장 → 즉시 복구 가능 |
| **동시성** | WHERE 조건 UPDATE (비관적 락 금지) |
| **후처리** | Spring Event + @Async (동기 처리 금지) |

### 6.2 체크리스트

- [ ] **READ는 로컬 DB만 사용** (SSAFY API 호출 X)
- [ ] **CUD는 SSAFY API 먼저 호출** → 성공 시 로컬 저장
- [ ] SSAFY API 호출은 @Transactional 밖에서 수행
- [ ] 로컬 DB 저장만 별도 Service로 분리하여 @Transactional 적용
- [ ] SSAFY 성공 + 로컬 실패 시 **SSAFY 응답 원본을 `failed_transaction`에 저장**
- [ ] 로컬 저장 실패 시 **즉시 3회 재시도** → 실패하면 스케줄러가 추가 재시도
- [ ] 타임아웃 발생 시 `pending_transaction` 기록
- [ ] 회비 납부, 카드 결제 등 이중 요청 방지를 WHERE 조건 UPDATE로 처리
- [ ] 타임라인 생성, 알림 발송은 @Async로 비동기 처리
- [ ] 잔액 불일치는 30분 동기화 스케줄러로 보정
- [ ] 실시간 정확성이 필요한 경우 SSAFY API 직접 호출

---

## 7. 참고: 대안 아키텍처 (검토 후 기각)

### 7.1 Saga 패턴 (분산 트랜잭션)

**개념**: SSAFY 성공 + 로컬 실패 시 SSAFY를 롤백(보상 트랜잭션)

**기각 이유:**
- SSAFY API가 롤백(취소) API를 제공하지 않을 수 있음
- 이미 결제된 거래를 취소하는 것은 금융 로직상 위험
- 복잡도 대비 실익이 적음 (로컬 실패는 극히 드물고, `failed_transaction`으로 충분)

### 7.2 로컬 DB를 Source of Truth로

**개념**: 우리 DB에서 잔액 관리, SSAFY는 실행만 위임

**기각 이유:**
- 금융 로직 검증 책임을 우리가 짐 (버그 위험)
- SSAFY와 로컬의 잔액 불일치 시 어느 쪽이 맞는지 판단 불가
- SSAFY API가 Source of Truth라는 전제를 위배

---

## 8. 결론

외부 API와 로컬 DB를 함께 사용하는 구조는 **READ/CUD 구분**, **트랜잭션 경계 분리**, **즉시 복구 가능성**만 명확하게 설계하면 안정적이고 확장 가능한 아키텍처가 된다.

**핵심:**
- **READ** = 로컬 DB만 (빠른 조회)
- **CUD** = SSAFY API → 로컬 DB (정합성 보장)
- **SSAFY** = 금융 로직 (Source of Truth)
- **로컬** = 조회 성능 + 통계 (캐시)
- **트랜잭션** = 로컬 DB 작업만
- **복구** = SSAFY 응답 원본 저장 → **즉시 복구 가능**

**복구 가능성:**
- SSAFY는 이미 성공했으므로 거래는 유효함
- SSAFY 응답 원본(`ssafy_response` JSON)을 저장하므로 언제든 로컬 DB에 재구성 가능
- 즉시 재시도 (3회) → 스케줄러 자동 재시도 → 관리자 수동 복구

이 패턴은 실무에서 **외부 결제 PG사**(Toss Payments, Stripe), **물류 API**, **재고 시스템** 등을 연동할 때도 동일하게 적용된다.
