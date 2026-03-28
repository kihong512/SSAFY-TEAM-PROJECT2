package com.backend.domain.meeting.controller;

import com.backend.domain.meeting.dto.request.CreateRequest;
import com.backend.domain.meeting.dto.response.CreateResponse;
import com.backend.domain.meeting.dto.response.DetailResponse;
import com.backend.domain.meeting.dto.response.MeetingSummary;
import com.backend.domain.meeting.dto.response.MemberPreview;
import com.backend.domain.meeting.service.MeetingService;
import com.backend.global.auth.CsrfCookieFilter;
import com.backend.global.auth.JwtAuthenticationFilter;
import com.backend.global.auth.OriginValidationFilter;
import com.backend.global.config.FileStorageConfig;
import com.backend.global.config.SecurityConfig;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.security.TestSecurityConfig;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.Import;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.test.web.servlet.MockMvc;

import static com.backend.support.web.TestRequestBuilders.authenticatedDelete;
import static com.backend.support.web.TestRequestBuilders.authenticatedGet;
import static com.backend.support.web.TestRequestBuilders.authenticatedJsonPost;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        controllers = MeetingController.class,
        excludeFilters = {
                @ComponentScan.Filter(type = FilterType.ASSIGNABLE_TYPE, classes = {
                        SecurityConfig.class,
                        JwtAuthenticationFilter.class,
                        CsrfCookieFilter.class,
                        OriginValidationFilter.class,
                        FileStorageConfig.class
                })
        }
)
@Import(TestSecurityConfig.class)
class MeetingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private MeetingService meetingService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    void 모임_생성은_success_data_message를_함께_반환한다() throws Exception {
        // 준비: 모임 생성 요청과 서비스 응답을 구성한다.
        CreateRequest request = new CreateRequest("봄 소풍", "설명", null, 30_000L, 15, 3.5);
        when(meetingService.createMeeting(1L, request)).thenReturn(new CreateResponse(100L, "ABCDEFGH"));

        // 실행: 인증된 사용자가 모임 생성을 요청한다.
        mockMvc.perform(authenticatedJsonPost("/api/v1/meetings", () -> objectMapper, request))
                // 검증: 공통 응답 래퍼와 message 필드가 함께 내려와야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.meetingId").value(100L))
                .andExpect(jsonPath("$.data.inviteCode").value("ABCDEFGH"))
                .andExpect(jsonPath("$.message").value("모임이 생성되었습니다."));
    }

    @Test
    void 인증되지_않은_모임조회는_401을_반환한다() throws Exception {
        // 준비: 별도 서비스 응답 없이 인증 실패만 검증한다.

        // 실행: 인증 없이 모임 상세 조회를 호출한다.
        mockMvc.perform(get("/api/v1/meetings/100"))
                // 검증: 보안 계층에서 401과 공통 에러 형식이 반환되어야 한다.
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("AUTH_001"));
    }

    @Test
    void 모임장_권한이_없으면_403_에러를_반환한다() throws Exception {
        // 준비: 삭제 요청 시 서비스에서 OWNER 권한 부족 예외를 던지도록 설정한다.
        doThrow(new BusinessException(ErrorCode.NOT_MEETING_OWNER)).when(meetingService).deleteMeeting(1L, 100L);

        // 실행: 인증된 사용자가 모임 삭제를 시도한다.
        mockMvc.perform(authenticatedDelete("/api/v1/meetings/{meetingId}", 100L))
                // 검증: 403과 도메인 에러 코드가 내려와야 한다.
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("MEETING_002"));
    }

    @Test
    void 모임_상세조회는_accountNo를_포함한다() throws Exception {
        // 준비: 서비스 응답에 계좌번호를 포함시킨다.
        DetailResponse response = new DetailResponse("봄 소풍", "ABCDEFGH", "123-456-789", List.of());
        when(meetingService.getMeeting(1L, 100L)).thenReturn(response);

        // 실행: 인증된 사용자가 모임 상세 조회를 요청한다.
        mockMvc.perform(authenticatedGet("/api/v1/meetings/{meetingId}", 100L))
                // 검증: 응답 데이터에 accountNo가 포함되어야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accountNo").value("123-456-789"))
                .andExpect(jsonPath("$.data.inviteCode").value("ABCDEFGH"));
    }
    @Test
    void 모임_목록_조회는_정렬_옵션을_서비스로_전달한다() throws Exception {
        when(meetingService.getMyMeetings(1L, 10, "latestTransaction")).thenReturn(List.of(
                new MeetingSummary(100L, "봄소풍", 320_000L, List.of(new MemberPreview(1L, "테스트", "")), 0, "OWNER", "123-456-789")
        ));

        mockMvc.perform(authenticatedGet("/api/v1/meetings?memberLimit=10&sortBy=latestTransaction"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].meetingId").value(100L))
                .andExpect(jsonPath("$.data[0].title").value("봄소풍"));
    }
}
