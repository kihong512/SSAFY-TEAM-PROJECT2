package com.backend.domain.timeline.controller;

import com.backend.domain.timeline.dto.request.CommentRequest;
import com.backend.domain.timeline.dto.request.PostForm;
import com.backend.domain.timeline.dto.response.PostIdResponse;
import com.backend.domain.timeline.dto.response.PostItem;
import com.backend.domain.timeline.service.TimelineService;
import com.backend.global.auth.CsrfCookieFilter;
import com.backend.global.auth.JwtAuthenticationFilter;
import com.backend.global.auth.OriginValidationFilter;
import com.backend.global.config.FileStorageConfig;
import com.backend.global.config.SecurityConfig;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.backend.support.security.TestSecurityConfig;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.Import;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import static com.backend.support.web.TestRequestBuilders.authenticatedGet;
import static com.backend.support.web.TestRequestBuilders.authenticatedJsonPost;
import static com.backend.support.web.TestRequestBuilders.authenticatedMultipart;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        controllers = TimelineController.class,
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
class TimelineControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private TimelineService timelineService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    void 타임라인_목록조회는_status_필드를_포함해_반환한다() throws Exception {
        // 준비: 게시글 목록 조회 결과에 상태값이 포함되도록 서비스 응답을 구성한다.
        PostItem post = new PostItem(
                200L,
                1L,
                "김싸피",
                "봄 소풍 기록",
                "PUBLISHED",
                LocalDateTime.of(2026, 3, 16, 9, 30),
                LocalDateTime.of(2026, 3, 16, 9, 30),
                List.of("#봄", "#피크닉"),
                "서울시 강남구",
                "서울시 강남구 역삼동",
                "함께 도시락을 먹었습니다.",
                18_000L,
                37.501,
                127.039,
                "TX-200",
                List.of("/images/1.jpg"),
                List.of()
        );
        when(timelineService.getPosts(1L, 100L, "2026-03-01", "2026-03-31", List.of("봄"))).thenReturn(List.of(post));

        // 실행: 인증된 사용자가 기간과 해시태그 조건으로 타임라인 목록을 조회한다.
        mockMvc.perform(authenticatedGet("/api/v1/meetings/{meetingId}/timeline?startDate=2026-03-01&endDate=2026-03-31&hashtag=봄", 100L))
                // 검증: 응답 데이터에 게시글 상태와 핵심 필드가 그대로 노출되어야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].postId").value(200L))
                .andExpect(jsonPath("$.data[0].status").value("PUBLISHED"))
                .andExpect(jsonPath("$.data[0].hashtags[0]").value("#봄"));
    }

    @Test
    void 타임라인_생성은_multipart_요청과_message를_반환한다() throws Exception {
        // 준비: 멀티파트 본문으로 생성할 게시글과 이미지 파일을 준비한다.
        MockMultipartFile image = new MockMultipartFile("images", "photo.jpg", "image/jpeg", "image-bytes".getBytes());
        when(timelineService.createPost(org.mockito.ArgumentMatchers.eq(1L), org.mockito.ArgumentMatchers.eq(100L), org.mockito.ArgumentMatchers.any(PostForm.class)))
                .thenReturn(new PostIdResponse(300L));

        // 실행: 인증된 사용자가 멀티파트 폼으로 게시글 작성을 요청한다.
        mockMvc.perform(authenticatedMultipart("/api/v1/meetings/{meetingId}/timeline", 100L)
                        .file(image)
                        .param("title", "봄 소풍")
                        .param("roadAddress", "서울시 강남구")
                        .param("date", "2026-03-16")
                        .param("time", "09:30")
                        .param("content", "도시락과 산책")
                        .param("spentAmount", "18000")
                        .param("hashtags", "봄", "피크닉"))
                // 검증: 생성 결과와 공통 응답 message가 함께 반환되어야 한다.
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.postId").value(300L))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void 인증되지_않은_타임라인_조회는_401을_반환한다() throws Exception {
        // 준비: 인증 실패만 확인하므로 서비스 스텁은 필요하지 않다.

        // 실행: 인증 정보 없이 타임라인 목록 조회를 호출한다.
        mockMvc.perform(get("/api/v1/meetings/100/timeline"))
                // 검증: 보안 계층에서 401 공통 에러 응답을 반환해야 한다.
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("AUTH_001"));
    }

    @Test
    void 임시게시글에는_댓글을_달_수_없으면_도메인_에러를_반환한다() throws Exception {
        // 준비: 댓글 등록 시 임시 게시글 제약 예외가 발생하도록 서비스 동작을 설정한다.
        CommentRequest request = new CommentRequest("댓글입니다.");
        doThrow(new BusinessException(ErrorCode.DRAFT_COMMENT_NOT_ALLOWED))
                .when(timelineService)
                .addComment(1L, 100L, 200L, "댓글입니다.");

        // 실행: 임시 게시글에 댓글 등록을 시도한다.
        mockMvc.perform(authenticatedJsonPost("/api/v1/meetings/{meetingId}/timeline/{postId}/comments", () -> new com.fasterxml.jackson.databind.ObjectMapper(), request, 100L, 200L))
                // 검증: 타임라인 전용 에러 코드가 400 응답으로 내려와야 한다.
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("TIMELINE_005"));
    }
}
