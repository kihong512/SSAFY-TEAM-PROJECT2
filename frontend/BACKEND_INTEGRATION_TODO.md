# 백엔드 연동 TODO

## 현재 실제 연동 완료
- 공통 API 클라이언트 분리: `src/lib/apiClient.js`
- 인증 API 공통 클라이언트 통합: `src/auth/authApi.js`
- 모임 목록/생성/상세/대시보드/멤버 조회
- 프로필 사용자/계좌 조회 및 로그아웃
- 개인 계좌 이체 내역 조회, 송금, 1원 인증 재시도 흐름
- 자동이체 목록 조회, 생성, 삭제
- 모임 지출 내역/캘린더 조회
- 회비 상태 조회, 정산 요청 생성
- 알림 목록 조회, 개별 읽음, 전체 읽음
- 타임라인 조회, 작성, 수정, 삭제, 댓글 CRUD, 지도 표시

## 목업 유지 항목
- 푸시 알림 토글 저장
- 회원 탈퇴
- 모임 설정/관리 상세 화면
- 모임 탈퇴 API 연동
- 일부 검색 버튼과 보조 UX
- 타임라인 수정 시 기존 이미지 부분 삭제 UI

## 백엔드 후속 필요 API 또는 계약 보완
- 타임라인 수정에서 기존 이미지를 부분 삭제하거나 순서를 재정렬하는 API
- 푸시 알림 설정 저장 API
- 회원 탈퇴 API
- 모임 탈퇴/관리 API
- 필요 시 타임라인 게시글 권한 표시용 추가 메타데이터 검토

## 이번 브랜치에서 반영한 계약 보완
- 타임라인 댓글 응답에 `commentId` 추가
- 타임라인 게시글 응답에 `authorId`, `authorName` 추가
- 타임라인 게시글 응답에 `postDate`, `address`, `latitude`, `longitude` 포함
- 모임 멤버 응답에 `meetingMemberId` 포함

## 실행 및 검증 방법
1. 백엔드 실행 후 `http://localhost:8080`에서 인증/데이터 API가 열려 있는지 확인합니다.
2. 프론트 `.env`의 `VITE_API_BASE_URL`이 `http://localhost:8080`인지 확인합니다.
3. 프론트에서 `npm run test`를 실행합니다.
4. 프론트에서 `npm run build`를 실행합니다.
5. 백엔드를 수정했으므로 `backend`에서 `.\gradlew.bat test`를 실행합니다.
6. `/groups`, `/groups/:id`, `/profile`, `/profile/history`, `/profile/transfer`, `/profile/auto-transfer`, `/billing?groupId=...`, `/timeline?groupId=...`, `/timeline/map?groupId=...` 흐름을 수동 확인합니다.
