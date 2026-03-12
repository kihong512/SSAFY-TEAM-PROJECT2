package com.backend.global.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    INVALID_INPUT(HttpStatus.BAD_REQUEST, "Invalid input."),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Authentication is required."),
    FORBIDDEN(HttpStatus.FORBIDDEN, "You do not have permission."),
    INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error."),

    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "User not found."),
    INVALID_PROVIDER(HttpStatus.BAD_REQUEST, "Unsupported social login provider."),
    SOCIAL_EMAIL_REQUIRED(HttpStatus.BAD_REQUEST, "Social account email is required."),
    TOKEN_EXPIRED(HttpStatus.UNAUTHORIZED, "Authentication token expired."),
    INVALID_REFRESH_TOKEN(HttpStatus.UNAUTHORIZED, "Refresh token is invalid."),

    MFA_CHALLENGE_EXPIRED(HttpStatus.UNAUTHORIZED, "MFA challenge expired."),
    MFA_ALREADY_ENABLED(HttpStatus.CONFLICT, "MFA is already enabled."),
    MFA_NOT_ENABLED(HttpStatus.BAD_REQUEST, "MFA is not enabled."),
    INVALID_OTP_CODE(HttpStatus.BAD_REQUEST, "OTP code is invalid."),
    INVALID_BACKUP_CODE(HttpStatus.BAD_REQUEST, "Backup code is invalid."),
    MFA_SETUP_NOT_FOUND(HttpStatus.BAD_REQUEST, "MFA setup session not found."),
    INVALID_MFA_DECISION(HttpStatus.BAD_REQUEST, "MFA decision is invalid."),

    MEETING_NOT_FOUND(HttpStatus.NOT_FOUND, "Meeting not found."),
    NOT_MEETING_OWNER(HttpStatus.FORBIDDEN, "Only meeting owner can perform this action."),
    MEETING_HAS_BALANCE(HttpStatus.BAD_REQUEST, "Meeting still has remaining balance."),

    ACCOUNT_NOT_FOUND(HttpStatus.NOT_FOUND, "Account not found."),
    INSUFFICIENT_BALANCE(HttpStatus.BAD_REQUEST, "Insufficient balance."),
    TRANSFER_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "Transfer limit exceeded."),

    ALREADY_PAID(HttpStatus.CONFLICT, "Fee already paid."),
    INVALID_FEE_STATUS(HttpStatus.BAD_REQUEST, "Invalid fee status."),
    FEE_ALREADY_PROCESSING(HttpStatus.CONFLICT, "Fee already processing."),

    ALREADY_PUBLISHED(HttpStatus.CONFLICT, "Post already published."),
    IMAGE_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "Image upload limit exceeded."),
    DRAFT_COMMENT_NOT_ALLOWED(HttpStatus.BAD_REQUEST, "Draft post does not allow comments."),

    INVALID_FILE_EXTENSION(HttpStatus.BAD_REQUEST, "Invalid file extension."),
    FILE_SIZE_EXCEEDED(HttpStatus.BAD_REQUEST, "File size exceeded."),
    FILE_UPLOAD_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "File upload failed."),
    FILE_NOT_FOUND(HttpStatus.NOT_FOUND, "File not found."),

    SSAFY_API_ERROR(HttpStatus.BAD_GATEWAY, "SSAFY API error."),
    SSAFY_TIMEOUT(HttpStatus.GATEWAY_TIMEOUT, "SSAFY API timeout.");

    private final HttpStatus httpStatus;
    private final String message;
}
