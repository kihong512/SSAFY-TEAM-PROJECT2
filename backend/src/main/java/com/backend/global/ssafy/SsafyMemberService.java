package com.backend.global.ssafy;

import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Slf4j
@Service
@RequiredArgsConstructor
public class SsafyMemberService {

    private static final String DUPLICATE_MEMBER_CODE = "E4002";
    private static final String MEMBER_NOT_FOUND_CODE = "E4003";
    private static final int SEARCH_RETRY_COUNT = 6;
    private static final long SEARCH_RETRY_BASE_DELAY_MS = 200L;
    private static final long SEARCH_RETRY_MAX_DELAY_MS = 1_000L;

    private final SsafyApiClient ssafyApiClient;

    public String ensureUserKey(String email) {
        String normalizedEmail = normalizeEmail(email);
        try {
            return extractUserKey(ssafyApiClient.registerMember(normalizedEmail), normalizedEmail);
        } catch (SsafyApiException e) {
            if (DUPLICATE_MEMBER_CODE.equalsIgnoreCase(e.getCode())) {
                log.info("SSAFY 회원이 이미 존재해 userKey를 조회합니다. email={}, code={}", normalizedEmail, e.getCode());
                return searchUserKeyWithRetry(normalizedEmail);
            }

            if ("TIMEOUT".equalsIgnoreCase(e.getCode())) {
                log.warn("SSAFY 회원 등록 요청이 시간 초과되었습니다. email={}", normalizedEmail);
                throw new BusinessException(ErrorCode.SSAFY_TIMEOUT, e.getMessage());
            }

            log.warn("SSAFY 회원 등록에 실패했습니다. email={}, code={}, message={}", normalizedEmail, e.getCode(), e.getMessage());
            throw new BusinessException(ErrorCode.SSAFY_API_ERROR, e.getMessage());
        }
    }

    private String searchUserKeyWithRetry(String email) {
        SsafyApiException lastException = null;

        for (int attempt = 1; attempt <= SEARCH_RETRY_COUNT; attempt += 1) {
            try {
                return extractUserKey(ssafyApiClient.searchMember(email), email);
            } catch (SsafyApiException e) {
                if ("TIMEOUT".equalsIgnoreCase(e.getCode())) {
                    log.warn("SSAFY 회원 조회 요청이 시간 초과되었습니다. email={}", email);
                    throw new BusinessException(ErrorCode.SSAFY_TIMEOUT, e.getMessage());
                }

                if (MEMBER_NOT_FOUND_CODE.equalsIgnoreCase(e.getCode())) {
                    lastException = e;
                    log.warn(
                            "SSAFY 회원 등록은 중복으로 확인됐지만 회원 조회는 아직 확인되지 않았습니다. email={}, attempt={}, code={}, message={}",
                            email,
                            attempt,
                            e.getCode(),
                            e.getMessage()
                    );

                    if (attempt == SEARCH_RETRY_COUNT) {
                        throw new BusinessException(ErrorCode.SSAFY_MEMBER_LOOKUP_FAILED, e.getMessage());
                    }

                    sleepBeforeRetry(attempt);
                    continue;
                }

                lastException = e;
                log.warn("SSAFY 회원 조회에 실패했습니다. email={}, attempt={}, code={}, message={}", email, attempt, e.getCode(), e.getMessage());

                if (attempt < SEARCH_RETRY_COUNT) {
                    sleepBeforeRetry(attempt);
                }
            }
        }

        throw new BusinessException(
                ErrorCode.SSAFY_API_ERROR,
                lastException != null ? lastException.getMessage() : "SSAFY 회원 조회에 실패했습니다."
        );
    }

    private String extractUserKey(SsafyApiClient.SsafyMemberResponse response, String email) {
        if (!StringUtils.hasText(response.userKey())) {
            throw new SsafyApiException("EMPTY_USER_KEY", "SSAFY userKey 응답이 비어 있습니다. email=" + email);
        }
        return response.userKey();
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private void sleepBeforeRetry(int attempt) {
        long delayMs = calculateRetryDelayMs(attempt);
        try {
            Thread.sleep(delayMs);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new BusinessException(ErrorCode.SSAFY_API_ERROR, "SSAFY 회원 조회 재시도가 중단되었습니다.");
        }
    }

    private long calculateRetryDelayMs(int attempt) {
        long exponentialDelay = SEARCH_RETRY_BASE_DELAY_MS * (1L << Math.max(attempt - 1, 0));
        return Math.min(exponentialDelay, SEARCH_RETRY_MAX_DELAY_MS);
    }
}
