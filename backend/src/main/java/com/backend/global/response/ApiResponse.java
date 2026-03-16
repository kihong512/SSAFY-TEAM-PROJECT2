package com.backend.global.response;

import com.backend.global.exception.ErrorCode;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private final boolean success;
    private final T data;
    private final ErrorDetail error;
    private final String message;

    public static <T> ApiResponse<T> success(T data) {
        return new ApiResponse<>(true, data, null, null);
    }

    public static <T> ApiResponse<T> success(T data, String message) {
        return new ApiResponse<>(true, data, null, message);
    }

    public static ApiResponse<?> error(ErrorCode code) {
        return new ApiResponse<>(false, null, new ErrorDetail(code), null);
    }

    public static ApiResponse<?> error(ErrorCode code, String details) {
        return new ApiResponse<>(false, null, new ErrorDetail(code, details), null);
    }

    @Getter
    public static class ErrorDetail {
        private final String code;
        private final String message;
        private final String details;

        public ErrorDetail(ErrorCode errorCode) {
            this.code = errorCode.getCode();
            this.message = errorCode.getMessage();
            this.details = null;
        }

        public ErrorDetail(ErrorCode errorCode, String details) {
            this.code = errorCode.getCode();
            this.message = errorCode.getMessage();
            this.details = details;
        }
    }
}
