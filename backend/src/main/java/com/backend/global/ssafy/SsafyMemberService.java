package com.backend.global.ssafy;

import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class SsafyMemberService {

    private static final String DUPLICATE_MEMBER_CODE = "E4002";

    private final SsafyApiClient ssafyApiClient;

    public String ensureUserKey(String email) {
        try {
            return ssafyApiClient.registerMember(email).userKey();
        } catch (SsafyApiException e) {
            if (DUPLICATE_MEMBER_CODE.equalsIgnoreCase(e.getCode())) {
                return searchUserKey(email);
            }

            if ("TIMEOUT".equalsIgnoreCase(e.getCode())) {
                throw new BusinessException(ErrorCode.SSAFY_TIMEOUT, e.getMessage());
            }

            throw new BusinessException(ErrorCode.SSAFY_API_ERROR, e.getMessage());
        }
    }

    private String searchUserKey(String email) {
        try {
            return ssafyApiClient.searchMember(email).userKey();
        } catch (SsafyApiException e) {
            if ("TIMEOUT".equalsIgnoreCase(e.getCode())) {
                throw new BusinessException(ErrorCode.SSAFY_TIMEOUT, e.getMessage());
            }
            throw new BusinessException(ErrorCode.SSAFY_API_ERROR, e.getMessage());
        }
    }
}
