# 알림 트리거 정의

현재 구현은 알림을 외부 푸시로 발송하지 않고 DB에 적재한다.

## 트리거 목록

| type | 발생 시점 | 대상 | targetUrl 예시 |
|------|-----------|------|----------------|
| `REMITTANCE` | 계좌 이체 성공 | 이체 요청 사용자 | `/account/transfer` |
| `CARD_ISSUED` | 카드 등록 성공 | 등록 사용자 | `/mypage/cards` |
| `PHOTO_REQUEST` | 모임 카드 결제 후 DRAFT 생성 | 결제 사용자 | `/meeting/{meetingId}/payment/{transactionUniqueNo}` |
| `MOIM_PAID` | 모임 카드 결제 완료 | 해당 모임 전체 멤버 | `/meeting/{meetingId}/payment` |
| `DUES_REQUEST` | 정산 생성 | 대상 멤버 | `/meeting/{meetingId}/dues` |
| `DUES_PAID` | 특정 사용자 납부 완료 처리 | 모임장 | `/meeting/{meetingId}/dues` |
| `SETTLEMENT` | 정산 이벤트 종료 | 활성 멤버 전체 | `/meeting/{meetingId}/settlement` |
| `OVERDUE` | 연체 이자 스케줄러 실행 | 연체 사용자 | `/meeting/{meetingId}/dues` |
| `AUTO_TRANSFER_SUCCESS` | 자동이체 성공 | 자동이체 소유자 | `/mypage/auto-transfer` |
| `AUTO_TRANSFER_FAIL` | 자동이체 실패 | 자동이체 소유자 | `/mypage/auto-transfer` |

## 비고

- 카드 결제 후처리는 `@Async` 이벤트로 처리한다.
- 알림 읽음 여부는 `notification.isRead`로 관리한다.
