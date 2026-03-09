# CLAUDE.md

이 문서는 본 저장소에서 Claude Code가 작업할 때 반드시 따라야 할 규칙을 정의한다.

---

## 프로젝트 규칙

모든 아키텍처, 패키지 구조, 계층별 책임, 도메인 규칙, API 컨벤션, 공통 응답 형식 등
프로젝트의 전체 개발 규칙은 **[AGENTS.md](./AGENTS.md)** 에 정의되어 있다.

**코드를 작성하기 전에 반드시 AGENTS.md를 읽고 따를 것.**

---

## 빠른 참조

- Java 17 / Spring Boot 3.x / Gradle / MySQL 8 / Redis
- 패키지 루트: `com.moim`
- 공통 응답: `ApiResponse<T>` (`global/response/`)
- 전역 예외 처리: `GlobalExceptionHandler` (`global/exception/`)
- 이미지 저장: EC2 로컬 디스크 (`/home/ubuntu/uploads/images/`)
- SSAFY API 클라이언트: `global/ssafy/`

---

## 빌드 & 실행

```bash
./gradlew build
./gradlew bootRun
./gradlew test
```
