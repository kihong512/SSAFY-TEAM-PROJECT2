# 알림 발송 로직 매핑

> 각 도메인 API의 비즈니스 로직에서 알림을 발송해야 하는 시점과 위치를 정리한 문서입니다.

---

## 알림 유형별 발송 위치

| 알림 유형 | 발송 위치 (API 문서) | 트리거 API | 발송 대상 | 비즈니스 로직 추가 위치 |
|----------|---------------------|-----------|---------|---------------------|
| **MEETING_INVITE** | `moim.md` | 모임 초대 발송 API | 초대받은 사용자 | 초대 생성 후 |
| **DUES_REQUEST** | `dues.md` | 회비 생성 API | 모임 멤버 전체 | 회비 요청 생성 후 |
| **DUES_PAID** | `dues.md` | 회비 납부 API | 모임장 | 회비 납부 완료 후 |
| **OVERDUE** | `dues.md` (배치) | 연체 체크 배치 | 미납 회원 | 연체 상태 변경 시 |
| **SETTLEMENT** | `settlement.md` | 정산 완료 API | 모임 멤버 전체 | 정산 완료 처리 후 |
| **PHOTO_REQUEST** | `payment.md` | 결제 생성 API | 결제한 사용자 | 결제 생성 후 |
| **AUTO_TRANSFER_SUCCESS** | `account.md` | 자동이체 실행 (배치) | 해당 사용자 | 자동이체 성공 후 |
| **AUTO_TRANSFER_FAIL** | `account.md` | 자동이체 실행 (배치) | 해당 사용자 | 자동이체 실패 후 |
| **DOCK_CHOCK** | `dues.md` | 독촉 발송 API | 미납 회원 | 독촉 요청 시 |
| **MOIM_PAID** | `payment.md` | 모임 결제 API | 모임 멤버 전체 | 모임 결제 완료 후 |
| **REMITTANCE** | `account.md` | 송금 API | 송금한 사용자 | 송금 완료 후 |
| **NEW_MEMBER** | `moim.md` | 멤버 추가 API | 모임장 | 멤버 추가 후 |
| **CARD_ISSUED** | `card.md` | 카드 발급 API | 신청한 사용자 | 카드 발급 완료 후 |

---

## 도메인별 알림 발송 구현 가이드

### 1. moim.md (모임)

#### API: 모임 초대 발송
- **알림 유형:** `MEETING_INVITE`
- **비즈니스 로직 추가 위치:**
  ```
  비즈니스 로직
  - 초대 정보를 `moim_invitation` 테이블에 저장
  - [추가] MEETING_INVITE 알림 발송
    - 대상: 초대받은 사용자 (inviteeId)
    - targetUrl: `/moim/{moimId}`
    - title: "{모임명}에 초대되었습니다"
    - body: "{초대자명}님이 회원님을 초대했습니다"
  ```

#### API: 멤버 추가
- **알림 유형:** `NEW_MEMBER`
- **비즈니스 로직 추가 위치:**
  ```
  비즈니스 로직
  - 멤버를 `moim_member` 테이블에 추가
  - [추가] NEW_MEMBER 알림 발송
    - 대상: 모임장 (moimLeaderId)
    - targetUrl: `/moim/{moimId}/members`
    - title: "새로운 멤버가 가입했습니다"
    - body: "{회원명}님이 {모임명}에 가입했습니다"
  ```

---

### 2. dues.md (회비)

#### API: 회비 생성
- **알림 유형:** `DUES_REQUEST`
- **비즈니스 로직 추가 위치:**
  ```
  비즈니스 로직
  - 회비 요청을 `dues` 테이블에 생성
  - [추가] DUES_REQUEST 알림 발송
    - 대상: 모임 멤버 전체 (moimId의 모든 멤버)
    - targetUrl: `/moim/{moimId}/dues`
    - title: "회비 납부 요청"
    - body: "{모임명} 회비 {금액}원을 납부해주세요"
  ```

#### API: 회비 납부
- **알림 유형:** `DUES_PAID`
- **비즈니스 로직 추가 위치:**
  ```
  비즈니스 로직
  - 회비 납부 상태를 PAID로 업데이트
  - [추가] DUES_PAID 알림 발송
    - 대상: 모임장 (moimLeaderId)
    - targetUrl: `/moim/{moimId}/dues`
    - title: "회비 납부 완료"
    - body: "{회원명}님이 회비를 납부했습니다"
  ```

#### API: 독촉 발송
- **알림 유형:** `DOCK_CHOCK`
- **비즈니스 로직 추가 위치:**
  ```
  비즈니스 로직
  - 독촉 이력을 기록
  - [추가] DOCK_CHOCK 알림 발송
    - 대상: 미납 회원 (unpaidMemberIds)
    - targetUrl: `/moim/{moimId}/dues`
    - title: "회비 납부 독촉"
    - body: "아직 납부하지 않은 회비가 있습니다"
  ```

#### 배치: 연체 체크
- **알림 유형:** `OVERDUE`
- **비즈니스 로직 추가 위치:**
  ```
  배치 작업 (스케줄러)
  - 납부 기한이 지난 회비를 OVERDUE 상태로 업데이트
  - [추가] OVERDUE 알림 발송
    - 대상: 연체 회원 (overdueMemberIds)
    - targetUrl: `/moim/{moimId}/dues`
    - title: "회비 연체 알림"
    - body: "회비 납부 기한이 지났습니다. 빠른 납부 부탁드립니다"
  ```

---

### 3. payment.md (결제)

#### API: 결제 생성
- **알림 유형:** `PHOTO_REQUEST`
- **비즈니스 로직 추가 위치:**
  ```
  비즈니스 로직
  - 결제 정보를 `payment` 테이블에 저장
  - [추가] PHOTO_REQUEST 알림 발송
    - 대상: 결제한 사용자 (payerId)
    - targetUrl: `/moim/{moimId}/payment/{paymentId}`
    - title: "영수증 사진 업로드 요청"
    - body: "결제 내역에 대한 영수증을 업로드해주세요"
  ```

#### API: 모임 결제
- **알림 유형:** `MOIM_PAID`
- **비즈니스 로직 추가 위치:**
  ```
  비즈니스 로직
  - 모임 결제 완료 처리
  - [추가] MOIM_PAID 알림 발송
    - 대상: 모임 멤버 전체 (moimId의 모든 멤버)
    - targetUrl: `/moim/{moimId}/payment`
    - title: "모임 결제 완료"
    - body: "{결제 내용} 결제가 완료되었습니다"
  ```

---

### 4. settlement.md (정산)

#### API: 정산 완료
- **알림 유형:** `SETTLEMENT`
- **비즈니스 로직 추가 위치:**
  ```
  비즈니스 로직
  - 정산 상태를 COMPLETED로 업데이트
  - [추가] SETTLEMENT 알림 발송
    - 대상: 모임 멤버 전체 (moimId의 모든 멤버)
    - targetUrl: `/moim/{moimId}/settlement`
    - title: "정산 완료"
    - body: "{모임명} 정산이 완료되었습니다"
  ```

---

### 5. account.md (계좌/송금)

#### API: 송금
- **알림 유형:** `REMITTANCE`
- **비즈니스 로직 추가 위치:**
  ```
  비즈니스 로직
  - 송금 처리 완료
  - [추가] REMITTANCE 알림 발송
    - 대상: 송금한 사용자 (senderId)
    - targetUrl: `/account/transfer`
    - title: "송금 완료"
    - body: "{받는사람}에게 {금액}원 송금이 완료되었습니다"
  ```

#### 배치: 자동이체 실행
- **알림 유형:** `AUTO_TRANSFER_SUCCESS`, `AUTO_TRANSFER_FAIL`
- **비즈니스 로직 추가 위치:**
  ```
  배치 작업 (스케줄러)
  - 자동이체 실행
  - [추가] 성공 시 AUTO_TRANSFER_SUCCESS 알림 발송
    - 대상: 해당 사용자 (userId)
    - targetUrl: `/mypage/auto-transfer`
    - title: "자동이체 성공"
    - body: "{금액}원 자동이체가 완료되었습니다"
  - [추가] 실패 시 AUTO_TRANSFER_FAIL 알림 발송
    - 대상: 해당 사용자 (userId)
    - targetUrl: `/mypage/auto-transfer`
    - title: "자동이체 실패"
    - body: "잔액 부족으로 자동이체가 실패했습니다"
  ```

---

### 6. card.md (카드)

#### API: 카드 발급 완료
- **알림 유형:** `CARD_ISSUED`
- **비즈니스 로직 추가 위치:**
  ```
  비즈니스 로직
  - 카드 발급 완료 처리
  - [추가] CARD_ISSUED 알림 발송
    - 대상: 신청한 사용자 (userId)
    - targetUrl: `/mypage/cards`
    - title: "카드 발급 완료"
    - body: "신청하신 카드가 발급되었습니다"
  ```

---

## 구현 시 참고사항

### 알림 발송 공통 로직

```java
// 예시: NotificationService.send()
notificationService.send(
    userId,           // 알림 받을 사용자 ID
    NotificationType, // 알림 유형 enum
    title,           // 알림 제목
    body,            // 알림 내용
    targetUrl        // 이동 경로
);
```

### DB 저장 + FCM 발송

1. `notification` 테이블에 알림 데이터 저장
2. FCM 토큰 조회 (`user_fcm_token` 테이블)
3. FCM 푸시 발송
4. 발송 실패 시 재시도 또는 로그 기록

---

## 체크리스트

각 도메인 API 문서의 **비즈니스 로직** 섹션에 위 내용을 추가하세요.

- [ ] moim.md - MEETING_INVITE, NEW_MEMBER
- [ ] dues.md - DUES_REQUEST, DUES_PAID, DOCK_CHOCK, OVERDUE
- [ ] payment.md - PHOTO_REQUEST, MOIM_PAID
- [ ] settlement.md - SETTLEMENT
- [ ] account.md - REMITTANCE, AUTO_TRANSFER_SUCCESS, AUTO_TRANSFER_FAIL
- [ ] card.md - CARD_ISSUED
