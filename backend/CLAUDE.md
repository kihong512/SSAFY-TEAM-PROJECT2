# CLAUDE.md

이 문서는 본 저장소에서 Claude Code가 작업할 때 반드시 따라야 할 아키텍처 및 개발 규칙을 정의한다.
모든 프로젝트 컨텍스트와 규칙은 AGENTS.md를 참고할 것.

본 프로젝트는 단순 CRUD 구현이 아닌,  
**도메인 중심 설계(DDD) + 동시성 안정성 + 명확한 트랜잭션 경계 + AI 협업 과정의 투명성**을 목표로 한다.

---

# 1. 프로젝트 개요

- Java 17
- Spring Boot 3.5.x
- Gradle 기반
- MySQL 사용
- REST API 서버
- 수강신청 시스템 구현

핵심 목표:

1. 정원 초과가 절대 발생하지 않도록 보장
2. 학생 18학점 제한 준수
3. 동일 시간대 수강 불가
4. 서버 시작 시 대규모 초기 데이터 자동 생성
5. 도메인 중심 설계 적용

---

# 2. 패키지 구조 규칙

## 2.1 최상위 구조

src/main/java/com/gdy/musinsa/
├── global/
└── domain/


---

## 2.2 domain 구조

각 도메인은 독립 패키지로 구성한다.

예시:

domain/ </br>
├── student/</br>
│ ├── controller/</br>
│ ├── dto/</br>
│ ├── entity/</br>
│ ├── repository/</br>
│ ├── service/</br>
│</br>
├── course/</br>
│ ├── controller/</br>
│ ├── dto/</br>
│ ├── entity/</br>
│ ├── repository/</br>
│ ├── service/</br>
│</br>
└── enrollment/</br>
├── controller/</br>
├── dto/</br>
├── entity/</br>
├── repository/</br>
├── service/</br>


---

# 3. 계층별 책임

## 3.1 Controller

- REST 엔드포인트 정의
- DTO 변환
- Service 호출만 수행
- 비즈니스 로직 작성 금지

---

## 3.2 Service

### 구조 규칙

- 반드시 인터페이스 + 구현체 분리
- 구현체에서 @Service 사용
- 트랜잭션은 구현체에서만 사용
- Controller에서 Repository 직접 호출 금지

예시:

CourseService (interface)
CourseServiceImpl (@Service)


### 책임

- 트랜잭션 경계 설정
- 엔티티 조회
- 도메인 메서드 호출
- 저장 및 반환

Service는 비즈니스 규칙을 직접 구현하지 않는다.

---

## 3.3 Repository

- JpaRepository 상속
- 쿼리 메서드 정의
- 비즈니스 로직 포함 금지

---

## 3.4 Entity (도메인 중심 설계 적용)

### 핵심 원칙

- 핵심 비즈니스 로직은 Entity 내부에 위치
- Entity는 자신의 정합성을 스스로 보장
- Service는 Entity의 메서드를 호출하는 역할만 수행

예시 개념:

- Course.enroll(student)
- Course.decreaseSeat()
- Student.validateCreditLimit()
- Enrollment.cancel()

---

# 4. Value Object (Embeddable) 패턴 강제 적용

본 프로젝트는 복잡한 비즈니스 로직을 단순 필드 집합으로 두지 않는다.

### 원칙

- 여러 필드에 대한 규칙이 존재하는 경우 반드시 VO(Embeddable)로 분리한다.
- VO는 불변 객체로 구현한다.
- 값 기반 동등성(equals/hashCode)을 구현한다.
- VO는 식별자를 가지지 않는다.

---

## 4.1 적용 대상 예시

### 1) Schedule (강의 시간)

구성:
- dayOfWeek
- startTime
- endTime

기능:
- conflictsWith(other)

---

### 2) Credits (학점)

기능:
- add()
- exceeds(limit)

---

### 3) Capacity (정원)

기능:
- hasSeat()
- increase()
- decrease()
- isFull()

---

## 4.2 구현 규칙

- @Embeddable 사용
- final 필드 사용 (가능한 한)
- setter 금지
- 값 기반 equals/hashCode 구현

---

# 5. global 구조

global/</br>
├── exception/</br>
├── response/</br>
└── config/</br>


---

## 5.1 전역 예외 처리

- @RestControllerAdvice 사용
- 공통 에러 응답 구조 사용

에러 응답 형식:

```json
{
  "code": "ERROR_CODE",
  "message": "설명",
  "details": "추가 정보"
}
```

## 5.2 공통 응답 처리
성공 응답도 일관된 형식으로 반환한다.

```
{
  "success": true,
  "data": { ... }
}
```
# 6. 동시성 제어 규칙 (절대 위반 금지)
핵심 요구사항
정원이 1명 남은 강좌에 100명이 동시에 신청해도 정확히 1명만 성공해야 한다.