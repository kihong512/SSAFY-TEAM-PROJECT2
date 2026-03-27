package com.backend.global.ssafy;

import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SsafyMemberServiceTest {

    @Mock
    private SsafyApiClient ssafyApiClient;

    @InjectMocks
    private SsafyMemberService ssafyMemberService;

    @Test
    void 중복_회원이면_일시적_조회_실패_후_재시도해_userKey를_반환한다() {
        when(ssafyApiClient.registerMember("user@test.com"))
                .thenThrow(new SsafyApiException("E4002", "이미 존재하는 ID입니다."));
        when(ssafyApiClient.searchMember("user@test.com"))
                .thenThrow(new SsafyApiException("Q1000", "일시적인 오류입니다."))
                .thenReturn(new SsafyApiClient.SsafyMemberResponse("user@test.com", "user", "user-key-1"));

        String userKey = ssafyMemberService.ensureUserKey("USER@test.com ");

        assertThat(userKey).isEqualTo("user-key-1");
        verify(ssafyApiClient, times(2)).searchMember("user@test.com");
    }

    @Test
    void 중복_회원인데_조회가_끝까지_E4003이면_SSAFY_MEMBER_LOOKUP_FAILED를_던진다() {
        when(ssafyApiClient.registerMember("user@test.com"))
                .thenThrow(new SsafyApiException("E4002", "이미 존재하는 ID입니다."));
        when(ssafyApiClient.searchMember("user@test.com"))
                .thenThrow(new SsafyApiException("E4003", "존재하지 않는 ID입니다."));

        assertThatThrownBy(() -> ssafyMemberService.ensureUserKey("user@test.com"))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.SSAFY_MEMBER_LOOKUP_FAILED);

        verify(ssafyApiClient, times(3)).searchMember("user@test.com");
    }

    @Test
    void 회원_재조회가_계속_실패하면_SSAFY_API_ERROR를_던진다() {
        when(ssafyApiClient.registerMember("user@test.com"))
                .thenThrow(new SsafyApiException("E4002", "이미 존재하는 ID입니다."));
        when(ssafyApiClient.searchMember("user@test.com"))
                .thenThrow(new SsafyApiException("Q1000", "일시적인 오류입니다."));

        assertThatThrownBy(() -> ssafyMemberService.ensureUserKey("user@test.com"))
                .isInstanceOf(BusinessException.class)
                .extracting(exception -> ((BusinessException) exception).getErrorCode())
                .isEqualTo(ErrorCode.SSAFY_API_ERROR);

        verify(ssafyApiClient, times(3)).searchMember("user@test.com");
    }
}
