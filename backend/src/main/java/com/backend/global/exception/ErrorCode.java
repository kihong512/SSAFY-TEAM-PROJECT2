package com.backend.global.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    INVALID_INPUT("COMMON_001", HttpStatus.BAD_REQUEST, "잘못된 입력입니다."),
    UNAUTHORIZED("AUTH_001", HttpStatus.UNAUTHORIZED, "인증이 필요합니다."),
    FORBIDDEN("AUTH_002", HttpStatus.FORBIDDEN, "권한이 없습니다."),
    INTERNAL_SERVER_ERROR("COMMON_500", HttpStatus.INTERNAL_SERVER_ERROR, "서버 내부 오류가 발생했습니다."),

    USER_NOT_FOUND("USER_001", HttpStatus.NOT_FOUND, "사용자를 찾을 수 없습니다."),
    INVALID_PROVIDER("AUTH_003", HttpStatus.BAD_REQUEST, "지원하지 않는 소셜 로그인 제공자입니다."),
    SOCIAL_EMAIL_REQUIRED("AUTH_004", HttpStatus.BAD_REQUEST, "소셜 계정 이메일이 필요합니다."),
    TOKEN_EXPIRED("AUTH_005", HttpStatus.UNAUTHORIZED, "인증 토큰이 만료되었습니다."),
    INVALID_REFRESH_TOKEN("AUTH_006", HttpStatus.UNAUTHORIZED, "리프레시 토큰이 유효하지 않습니다."),

    MFA_CHALLENGE_EXPIRED("AUTH_007", HttpStatus.UNAUTHORIZED, "MFA 인증 시간이 만료되었습니다."),
    MFA_ALREADY_ENABLED("AUTH_008", HttpStatus.CONFLICT, "이미 MFA가 활성화되어 있습니다."),
    MFA_NOT_ENABLED("AUTH_009", HttpStatus.BAD_REQUEST, "MFA가 활성화되어 있지 않습니다."),
    INVALID_OTP_CODE("AUTH_010", HttpStatus.BAD_REQUEST, "OTP 코드가 올바르지 않습니다."),
    INVALID_BACKUP_CODE("AUTH_011", HttpStatus.BAD_REQUEST, "백업 코드가 올바르지 않습니다."),
    MFA_SETUP_NOT_FOUND("AUTH_012", HttpStatus.BAD_REQUEST, "MFA 설정 세션을 찾을 수 없습니다."),
    INVALID_MFA_DECISION("AUTH_013", HttpStatus.BAD_REQUEST, "허용되지 않은 MFA 선택입니다."),

    MEETING_NOT_FOUND("MEETING_001", HttpStatus.NOT_FOUND, "모임을 찾을 수 없습니다."),
    NOT_MEETING_OWNER("MEETING_002", HttpStatus.FORBIDDEN, "모임장만 가능한 작업입니다."),
    NOT_MEETING_MEMBER("MEETING_003", HttpStatus.FORBIDDEN, "모임 멤버가 아닙니다."),
    INVALID_INVITE_CODE("MEETING_004", HttpStatus.BAD_REQUEST, "초대 코드가 올바르지 않습니다."),
    DUPLICATE_MEETING_MEMBER("MEETING_005", HttpStatus.CONFLICT, "이미 모임에 참여 중입니다."),
    MEETING_HAS_BALANCE("MEETING_006", HttpStatus.BAD_REQUEST, "모임 계좌 잔액이 남아 있습니다."),
    MEETING_ACCOUNT_REQUIRED("MEETING_007", HttpStatus.BAD_REQUEST, "모임 공용 계좌가 필요합니다."),
    INVALID_MEETING_STATUS("MEETING_008", HttpStatus.BAD_REQUEST, "현재 모임 상태에서는 처리할 수 없습니다."),

    ACCOUNT_NOT_FOUND("ACCOUNT_001", HttpStatus.NOT_FOUND, "계좌를 찾을 수 없습니다."),
    ACCOUNT_NOT_OWNED("ACCOUNT_002", HttpStatus.FORBIDDEN, "본인 계좌만 사용할 수 있습니다."),
    INSUFFICIENT_BALANCE("ACCOUNT_005", HttpStatus.BAD_REQUEST, "잔액이 부족합니다."),
    TRANSFER_LIMIT_EXCEEDED("ACCOUNT_006", HttpStatus.BAD_REQUEST, "이체 한도를 초과했습니다."),
    ACCOUNT_ALREADY_LINKED("ACCOUNT_007", HttpStatus.CONFLICT, "이미 다른 모임에 연결된 계좌입니다."),

    CARD_NOT_FOUND("CARD_001", HttpStatus.NOT_FOUND, "카드를 찾을 수 없습니다."),
    CARD_ALREADY_REGISTERED("CARD_002", HttpStatus.CONFLICT, "이미 등록된 카드입니다."),
    CARD_PAYMENT_NOT_FOUND("CARD_003", HttpStatus.NOT_FOUND, "결제 내역을 찾을 수 없습니다."),

    FEE_EVENT_NOT_FOUND("FEE_001", HttpStatus.NOT_FOUND, "정산 이벤트를 찾을 수 없습니다."),
    MEMBER_FEE_NOT_FOUND("FEE_002", HttpStatus.NOT_FOUND, "멤버 정산 정보를 찾을 수 없습니다."),
    ALREADY_PAID("FEE_003", HttpStatus.CONFLICT, "이미 납부가 완료되었습니다."),
    INVALID_FEE_STATUS("FEE_004", HttpStatus.BAD_REQUEST, "정산 상태가 올바르지 않습니다."),
    FEE_ALREADY_PROCESSING("FEE_005", HttpStatus.CONFLICT, "이미 처리 중인 정산입니다."),
    INVALID_SETTLEMENT_REQUEST("FEE_006", HttpStatus.BAD_REQUEST, "정산 요청 값이 올바르지 않습니다."),

    POST_NOT_FOUND("TIMELINE_001", HttpStatus.NOT_FOUND, "게시물을 찾을 수 없습니다."),
    COMMENT_NOT_FOUND("TIMELINE_002", HttpStatus.NOT_FOUND, "댓글을 찾을 수 없습니다."),
    ALREADY_PUBLISHED("TIMELINE_003", HttpStatus.CONFLICT, "이미 발행된 게시물입니다."),
    IMAGE_LIMIT_EXCEEDED("TIMELINE_004", HttpStatus.BAD_REQUEST, "이미지는 최대 10장까지 가능합니다."),
    DRAFT_COMMENT_NOT_ALLOWED("TIMELINE_005", HttpStatus.BAD_REQUEST, "임시 게시물에는 댓글을 작성할 수 없습니다."),

    INVALID_FILE_EXTENSION("FILE_001", HttpStatus.BAD_REQUEST, "허용되지 않는 파일 확장자입니다."),
    FILE_SIZE_EXCEEDED("FILE_002", HttpStatus.BAD_REQUEST, "파일 크기가 제한을 초과했습니다."),
    FILE_UPLOAD_FAILED("FILE_003", HttpStatus.INTERNAL_SERVER_ERROR, "파일 업로드에 실패했습니다."),
    FILE_NOT_FOUND("FILE_004", HttpStatus.NOT_FOUND, "파일을 찾을 수 없습니다."),

    NOTIFICATION_NOT_FOUND("NOTI_001", HttpStatus.NOT_FOUND, "알림을 찾을 수 없습니다."),

    AUTO_TRANSFER_NOT_FOUND("AUTO_001", HttpStatus.NOT_FOUND, "자동 이체 설정을 찾을 수 없습니다."),
    INVALID_TRANSFER_DAY("AUTO_002", HttpStatus.BAD_REQUEST, "잘못된 이체 일자입니다."),
    DUPLICATE_AUTO_TRANSFER("AUTO_003", HttpStatus.BAD_REQUEST, "중복된 자동 이체 설정이 존재합니다."),
    DEPOSIT_ACCOUNT_REQUIRED("AUTO_004", HttpStatus.BAD_REQUEST, "입금 계좌 정보가 필요합니다."),

    DASHBOARD_NOT_AVAILABLE("DASH_001", HttpStatus.NOT_FOUND, "모임 정보를 찾을 수 없습니다."),

    SSAFY_API_ERROR("SSAFY_001", HttpStatus.BAD_GATEWAY, "SSAFY API 호출 중 오류가 발생했습니다."),
    SSAFY_TIMEOUT("SSAFY_002", HttpStatus.GATEWAY_TIMEOUT, "SSAFY API 응답 시간이 초과되었습니다."),
    LOCAL_SAVE_FAILED("SSAFY_003", HttpStatus.INTERNAL_SERVER_ERROR, "외부 거래 성공 후 로컬 저장에 실패했습니다."),
    SSAFY_MEMBER_LOOKUP_FAILED("SSAFY_004", HttpStatus.CONFLICT, "SSAFY 회원 정보를 확인할 수 없습니다."),

    AI_IMAGE_REQUIRED("AI_001", HttpStatus.BAD_REQUEST, "사진을 1장 이상 업로드해야 합니다."),
    AI_API_ERROR("AI_002", HttpStatus.BAD_GATEWAY, "AI 분석 중 오류가 발생했습니다.");

    private final String code;
    private final HttpStatus httpStatus;
    private final String message;
}
