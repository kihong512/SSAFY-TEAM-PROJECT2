package com.backend.global.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    // 공통
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "잘못된 입력입니다"),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "인증이 필요합니다"),
    FORBIDDEN(HttpStatus.FORBIDDEN, "권한이 없습니다"),

    // 유저
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없습니다"),

    // 모임
    MEETING_NOT_FOUND(HttpStatus.NOT_FOUND, "모임을 찾을 수 없습니다"),
    NOT_MEETING_OWNER(HttpStatus.FORBIDDEN, "모임장만 가능한 작업입니다"),
    MEETING_HAS_BALANCE(HttpStatus.BAD_REQUEST, "잔액이 남아있어 해산할 수 없습니다"),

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

    // SSAFY
    SSAFY_API_ERROR(HttpStatus.BAD_GATEWAY, "금융 API 오류가 발생했습니다"),
    SSAFY_TIMEOUT(HttpStatus.GATEWAY_TIMEOUT, "금융 API 응답 시간 초과");

    private final HttpStatus httpStatus;
    private final String message;
}
