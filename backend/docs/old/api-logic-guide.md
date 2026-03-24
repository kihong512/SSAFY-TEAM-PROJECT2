# API 로직 가이드

각 API 엔드포인트의 동작 흐름을 간결하게 정리한 문서.

---

## 1. Meeting (모임)

### `GET /api/v1/meetings` — 내 모임 목록 조회

- 메인 화면에서 내가 참여한 모임 목록을 보여줄 때 사용
- `memberLimit` 파라미터로 화면에 보여줄 멤버 수 제한 (기본 3)
- DB에서 내가 ACTIVE 멤버인 모임 전체 조회 → 모임별로 memberLimit만큼 멤버 프리뷰 + 나머지 인원 수 계산
- 응답: meetingId, title, balance, members[].profileImg, remainingMemberCount, role

### `GET /api/v1/meetings/{meetingId}` — 모임 상세 조회

- 모임 설정/관리 페이지에서 사용
- 활성 멤버 여부 확인 → Meeting 엔티티 조회 → 전체 멤버 목록 조회
- 응답: title, inviteCode, members[](userId, userName, profileImg, role)

### `POST /api/v1/meetings` — 모임 생성

- 새 모임을 만들 때 사용
- 요청: title, description, coverImg, duesAmount, duesDay, lateInterestRate, meetingAccountId
- 계좌 소유권 확인 → 계좌 인증 여부 확인 → 다른 모임에 연결된 계좌인지 확인 → Meeting 엔티티 생성 → 요청자를 OWNER로 MeetingMember 저장
- 응답: meetingId, inviteCode

### `PATCH /api/v1/meetings/{meetingId}` — 모임 정보 수정

- 방장이 모임 정보를 수정할 때 사용
- OWNER 권한 확인 → 계좌 소유권/인증/중복 연결 확인 → Meeting 엔티티 업데이트

### `DELETE /api/v1/meetings/{meetingId}` — 모임 삭제

- 방장이 모임을 삭제할 때 사용
- OWNER 권한 확인 → soft delete (status 변경)

### `POST /api/v1/meetings/join` — 모임 참여

- 초대 코드로 모임에 참여할 때 사용
- 요청: inviteCode
- 초대 코드로 모임 조회 → 중복 참여 체크 → MeetingMember(MEMBER) 저장
- 응답: meetingId

### `GET /api/v1/meetings/{meetingId}/members` — 모임 멤버 목록

- 모임의 전체 멤버 목록을 볼 때 사용
- 활성 멤버 여부 확인 → ACTIVE 상태 멤버 전체 조회
- 응답: members[](userId, userName, profileImg, role)

---

## 2. Dashboard (모임 대시보드)

### `GET /api/v1/meetings/{meetingId}/dashboard` — 모임 대시보드

- 모임 상세 페이지 진입 시 사용, `memberLimit` 파라미터로 회비 현황에 보여줄 멤버 수 제한 (기본 5)
- 활성 멤버 확인 후 4개 섹션 데이터를 한 번에 조립:
  1. **meetingSummary**: Meeting 엔티티에서 이름, 잔액, 회비 타입(REGULAR/IRREGULAR), 회비 금액 추출
  2. **expenses**: CardPayment에서 해당 모임의 APPROVED 결제 상위 2건 조회 → categoryName, merchantName, amount
  3. **timelines**: TimelinePost에서 해당 모임의 최신 2건 조회 → 첫 번째 이미지 URL 포함
  4. **feeStatus**: 이번 달 MemberFee 조회 → memberLimit만큼 멤버 납부 현황 + totalMemberCount, paidMemberCount

---

## 3. Account (계좌)

### `GET /api/v1/accounts/me` — 내 계좌 목록 조회

- 내 정보 페이지에서 내 계좌를 보여줄 때 사용
- DB에서 userId로 ACTIVE 계좌 전체 조회
- 응답: accountId, bankCode, bankName, accountNo, accountName, accountBalance

### `GET /api/v1/accounts/{accountId}/transactions` — 개인 계좌 거래내역 조회

- 내 계좌 상세 거래내역 페이지에서 사용
- 파라미터: year, month (필수), transactionType, category (선택)
- 계좌 소유권 확인 → DB에서 년월 + 필터 조건으로 거래내역 검색
- 응답: transactionDate, transactionTime, transactionType(1=입금/2=출금), transactionBalance, categoryName, merchantName

### `POST /api/v1/accounts/{accountId}/verify/send` — 계좌 인증 요청

- 1원 인증 시작 시 사용
- 계좌 소유권 확인 → SSAFY API(`openAccountAuth`) 호출하여 1원 송금 + 인증 코드 전송

### `POST /api/v1/accounts/{accountId}/verify/confirm` — 계좌 인증 확인

- 1원 인증 코드를 입력하여 확인할 때 사용
- 요청: authCode, authText
- 계좌 소유권 확인 → SSAFY API(`checkAuthCode`) 호출 → 성공 시 `markAccountVerified()`로 DB에 인증 상태 저장
- 로컬 저장 실패 시 failed_transaction에 기록하여 스케줄러가 재시도

### `POST /api/v1/accounts/{accountId}/transfer` — 이체

- 이체하기 페이지에서 사용
- 요청: depositBankCode, depositAccountNo, transactionBalance, withdrawalAccountNo
- 계좌 소유권 + 인증 여부 확인 → SSAFY API(`transfer`) 호출 → 성공 시 `saveTransferResult()`로 AccountTransaction 저장 + 잔액 업데이트 + 알림 발송
- SSAFY 타임아웃 시 pending_transaction에 기록 → 스케줄러가 거래내역 조회로 확인
- 로컬 저장 실패 시 failed_transaction에 기록 → 스케줄러가 재시도

### `GET /api/v1/meetings/{meetingId}/account/transactions` — 모임 계좌 거래내역 조회

- 모임 소비 내역 더보기 페이지에서 사용
- 파라미터: year, month (필수), transactionType, category (선택)
- 활성 멤버 확인 → 모임 공용 계좌 조회 → DB에서 년월 + 필터 조건으로 거래내역 검색
- 응답: 개인 계좌 거래내역과 동일한 구조

### `GET /api/v1/meetings/{meetingId}/account/transactions/calendar` — 모임 달력 조회

- 소비 내역 더보기의 달력 뷰에서 사용
- 파라미터: year, month
- 활성 멤버 확인 → 모임 계좌의 해당 월 거래내역 조회 → 날짜별로 입금/출금 합산
- 응답: date, depositAmount, withdrawalAmount (날짜별)
- 프론트에서 입금/출금에 따라 색깔 구분 + 금액 표시

---

## 4. Card (카드)

### `GET /api/v1/cards` — 내 카드 목록 조회

- 내 카드 관리 페이지에서 사용
- DB에서 userId로 ACTIVE 카드 전체 조회
- 응답: cardNo, cardName, expiryDate 등

### `POST /api/v1/cards` — 카드 등록

- 새 카드를 등록할 때 사용
- 요청: cardNo, cvc, withdrawalAccountNo, cardName
- 카드 중복 체크 → SSAFY API(`registerCard`) 호출 → 성공 시 `saveRegisteredCard()`로 UserCard 저장 + 알림 발송
- 로컬 저장 실패 시 failed_transaction에 기록 → 스케줄러가 재시도

### `DELETE /api/v1/cards/{cardNo}` — 카드 삭제

- 카드를 삭제할 때 사용
- 카드 소유권 확인 → soft delete (status 변경)
- 로컬 전용 작업, SSAFY 호출 없음

### `POST /api/v1/cards/{cardNo}/payment` — 카드 결제

- 카드로 결제할 때 사용
- 요청: amount, merchantName, meetingId(선택)
- 카드 소유권 확인 → meetingId 있으면 모임 멤버 확인 → SSAFY API(`payCard`) 호출 → 성공 시 `persistApprovedPayment()`로 CardPayment 저장 + 연결 계좌 잔액 미러링 + 모임 결제면 타임라인 DRAFT 자동 생성 (비동기 이벤트)
- SSAFY 타임아웃 시 pending_transaction에 기록
- 로컬 저장 실패 시 failed_transaction에 기록 → 스케줄러가 재시도
- 응답: paymentUniqueNo

### `POST /api/v1/cards/payments/{paymentUniqueNo}/cancel` — 결제 취소

- 카드 결제를 취소할 때 사용
- 결제 내역 조회 + 소유권 확인 → SSAFY API(`cancelCardPayment`) 호출 → 성공 시 `saveCancellation()`으로 CardPayment 상태 변경 + 환불 거래내역 미러링
- 로컬 저장 실패 시 failed_transaction에 기록 → 스케줄러가 재시도

---

## 5. Fee (회비/정산)

### `GET /api/v1/meetings/{meetingId}/fees` — 회비 현황 조회

- 모임의 전체 회비 납부 현황을 볼 때 사용
- 활성 멤버 확인 → DB에서 해당 모임의 MemberFee 전체 조회
- 응답: userName, amount, status(PENDING/PROCESSING/COMPLETED)

### `POST /api/v1/meetings/{meetingId}/settlements` — 정산 요청 생성

- 방장이 회비/정산을 요청할 때 사용 (비정규 모임의 재미 요소 포함)
- 요청: totalAmount, description, type(EQUAL/RANDOM/RESCUE/REGULAR), targetMemberIds, memberAmounts(RANDOM용), rescueMemberIds(RESCUE용)
- OWNER 권한 확인 → 분배 방식에 따라 멤버별 금액 계산:
  - **EQUAL/REGULAR**: totalAmount / 인원수 (나머지는 앞 멤버에 +1)
  - **RANDOM**: 프론트에서 보낸 memberAmounts 그대로 사용 (합계 검증)
  - **RESCUE**: rescueMemberIds 제외한 멤버로 균등 분배
- FeeEvent 저장 → 멤버별 MemberFee(PENDING) 저장 → 대상 멤버에게 알림 발송
- 응답: feeEventId, memberFees[](memberId, amount)

### `PATCH /api/v1/meetings/{meetingId}/settlements/{feeEventId}/members/{memberId}` — 멤버 납부 완료 처리

- 방장이 특정 멤버의 납부를 완료 처리할 때 사용
- OWNER 권한 확인 → MemberFee 조회 → 상태 전이 (PENDING → PROCESSING → PAID) → 방장에게 알림 발송

### `PATCH /api/v1/meetings/{meetingId}/settlements/{feeEventId}/complete` — 정산 이벤트 종료

- 방장이 전체 정산을 종료할 때 사용
- OWNER 권한 확인 → FeeEvent 상태를 COMPLETED로 변경 → 전체 멤버에게 알림 발송

---

## 6. Timeline (타임라인)

### `GET /api/v1/meetings/{meetingId}/timeline` — 타임라인 게시물 목록 조회

- 모임 타임라인 페이지에서 사용
- 파라미터: startDate, endDate (선택, yyyy-MM-dd), hashtag (선택, 복수 가능)
- 활성 멤버 확인 → DB에서 날짜 범위 필터링 (startDate~endDate) → 해시태그 필터링 → 게시물별 이미지/댓글 조회
- 응답: postId, title, status, createdAt, hashtags, roadAddress, content, spentAmount, images[], comments[]

### `POST /api/v1/meetings/{meetingId}/timeline` — 게시물 작성

- 타임라인에 새 글을 작성할 때 사용 (multipart/form-data)
- 요청: title, roadAddress, date, time, content, spentAmount, latitude, longitude, address, hashtags, images
- 활성 멤버 확인 → TimelinePost(PUBLISHED) 저장 → 이미지 파일 EC2 로컬 디스크에 저장 + PostImage 레코드 저장
- 응답: postId

### `PATCH /api/v1/meetings/{meetingId}/timeline/{postId}` — 게시물 수정

- 게시물을 수정하거나 DRAFT를 발행할 때 사용 (multipart/form-data)
- 작성자 또는 OWNER만 가능
- DRAFT → PUBLISHED 전환 / PUBLISHED → 내용 업데이트
- images 포함 시 기존 이미지 전체 삭제 후 새 이미지로 교체

### `DELETE /api/v1/meetings/{meetingId}/timeline/{postId}` — 게시물 삭제

- 작성자 또는 OWNER만 가능
- 이미지 파일 삭제 + PostImage 삭제 + 댓글 전체 삭제 + TimelinePost 삭제

### `GET /api/v1/meetings/{meetingId}/timeline/{postId}/comments` — 댓글 조회

- 게시물의 전체 댓글을 볼 때 사용
- 활성 멤버 확인 → 댓글 목록 조회 (createdAt ASC)

### `POST /api/v1/meetings/{meetingId}/timeline/{postId}/comments` — 댓글 작성

- 요청: content
- 활성 멤버 확인 → TimelineComment 저장
- DRAFT 게시물에는 댓글 불가

### `PATCH /api/v1/meetings/{meetingId}/timeline/{postId}/comments/{commentId}` — 댓글 수정

- 작성자만 가능
- 댓글 내용 업데이트

### `DELETE /api/v1/meetings/{meetingId}/timeline/{postId}/comments/{commentId}` — 댓글 삭제

- 작성자만 가능
- TimelineComment 삭제

---

## 7. Auto Transfer (자동이체)

### `GET /api/v1/auto-transfers` — 자동이체 목록 조회

- 자동이체 관리 페이지에서 사용
- DB에서 userId로 ACTIVE 자동이체 전체 조회 → 다음 이체일 계산
- 응답: autoTransferId, meetingName(모임 기반이면), depositAccount, depositBankName, withdrawalAccount, amount, transferDay, nextTransferDate, status

### `POST /api/v1/auto-transfers` — 자동이체 등록

- 자동이체 설정 페이지에서 사용 (모임 기반 / 직접 입력 모두 지원)
- 요청: meetingId(선택), depositBankCode(직접입력 시), depositAccountNo(직접입력 시), amount, transferDay
- **모임 기반**: meetingId 있으면 → 활성 멤버 확인 → 모임 공용 계좌 정보를 입금 계좌로 자동 설정
- **직접 입력**: meetingId null → depositBankCode, depositAccountNo 사용
- 사용자의 최신 인증 계좌를 출금 계좌로 자동 설정 → 중복 체크 → AutoTransfer 저장
- 응답: autoTransferId

### `DELETE /api/v1/auto-transfers/{autoTransferId}` — 자동이체 해제

- 자동이체를 취소할 때 사용
- 소유권 확인 → status를 INACTIVE로 변경

---

## 8. Notification (알림)

### `GET /api/v1/notifications` — 알림 목록 조회

- 알림 페이지에서 사용
- DB에서 userId로 전체 알림 조회 (최신순)
- 응답: notificationId, type, title, body, targetUrl, isRead, createdAt

### `PATCH /api/v1/notifications/{notificationId}/read` — 알림 읽음 처리

- 개별 알림을 읽음 처리할 때 사용
- 소유권 확인 → isRead = true 로 변경

### `PATCH /api/v1/notifications/read-all` — 전체 알림 읽음 처리

- 모든 알림을 한 번에 읽음 처리할 때 사용
- 해당 사용자의 전체 알림 일괄 읽음 처리

---

## 9. 스케줄러 (자동 실행 작업)

| 작업 | 메서드 | 설명 |
|------|--------|------|
| 자동이체 실행 | `AutoTransferService.executeScheduledTransfers()` | 매일 실행, 오늘이 이체일인 자동이체를 찾아 AccountService.transfer() 호출 |
| 회비 연체 이자 | `FeeService.applyOverdueInterest()` | 매일 실행, 납부 기한 초과 + PENDING인 MemberFee에 일일 이자 가산 |
| 계좌 잔액 동기화 | `AccountService.syncMeetingBalances()` | 주기적 실행, SSAFY API로 실제 잔액 조회 후 로컬 DB 업데이트 |
| 실패 거래 재처리 | `SsafyRecoveryService.retryFailedTransactions()` | 주기적 실행, failed_transaction 테이블에서 PENDING 건 재시도 (최대 3회) |
| 보류 거래 확인 | `SsafyRecoveryService.resolvePendingTransactions()` | 주기적 실행, pending_transaction 테이블에서 TIMEOUT 건을 거래내역 조회로 해소 |
