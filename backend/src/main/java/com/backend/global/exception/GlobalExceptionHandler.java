package com.backend.global.exception;

import com.backend.global.response.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import java.util.stream.Collectors;
import com.backend.global.exception.ErrorCode;
import com.backend.global.ssafy.SsafyApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResponse<?>> handleBusinessException(BusinessException e, HttpServletRequest request) {
        if (e.getErrorCode() == ErrorCode.INVALID_REFRESH_TOKEN && isRefreshRequest(request)) {
            log.debug("리프레시 토큰 검증이 실패했습니다. path={}, message={}", request.getRequestURI(), e.getMessage());
        } else {
            log.warn("비즈니스 예외가 발생했습니다. code={}, message={}", e.getErrorCode().getCode(), e.getMessage());
        }

        return ResponseEntity
                .status(e.getErrorCode().getHttpStatus())
                .body(ApiResponse.error(e.getErrorCode(), e.getDetails()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<?>> handleValidationException(MethodArgumentNotValidException e) {
        String details = e.getBindingResult().getFieldErrors().stream()
                .map(fieldError -> fieldError.getField() + ": " + fieldError.getDefaultMessage())
                .collect(Collectors.joining(", "));

        return ResponseEntity
                .badRequest()
                .body(ApiResponse.error(ErrorCode.INVALID_INPUT, details));
    }

    @ExceptionHandler(SsafyApiException.class)
    public ResponseEntity<ApiResponse<?>> handleSsafyApiException(SsafyApiException e) {
        log.warn("SSAFY API Exception: code={}, message={}", e.getCode(), e.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ErrorCode.SSAFY_API_ERROR, e.getMessage()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<?>> handleException(Exception e) {
        log.error("Unhandled Exception: 처리하지 못한 예외가 발생했습니다. message={}", e.getMessage(), e);
        
        try (java.io.PrintWriter pw = new java.io.PrintWriter(new java.io.FileWriter("error.txt", true))) {
            pw.println("--- ERROR ---");
            e.printStackTrace(pw);
            pw.println();
        } catch (java.io.IOException io) {
            log.error("Failed to write error to file", io);
        }

        String debugMessage = String.format("[%s] %s", e.getClass().getSimpleName(), e.getMessage());
        return ResponseEntity
                .internalServerError()
                .body(ApiResponse.error(ErrorCode.INTERNAL_SERVER_ERROR, debugMessage));
    }

    private boolean isRefreshRequest(HttpServletRequest request) {
        return request != null && "/api/v1/auth/refresh".equals(request.getRequestURI());
    }
}
