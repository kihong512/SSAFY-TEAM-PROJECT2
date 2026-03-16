package com.backend.domain.timeline.controller;

import com.backend.domain.timeline.dto.request.CommentRequest;
import com.backend.domain.timeline.dto.request.PostForm;
import com.backend.domain.timeline.dto.response.CommentItem;
import com.backend.domain.timeline.dto.response.PostIdResponse;
import com.backend.domain.timeline.dto.response.PostItem;
import com.backend.domain.timeline.service.TimelineService;
import com.backend.global.auth.UserPrincipal;
import com.backend.global.response.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/meetings/{meetingId}/timeline")
public class TimelineController {

    private final TimelineService timelineService;

    @GetMapping
    public ApiResponse<List<PostItem>> getPosts(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) List<String> hashtag
    ) {
        return ApiResponse.success(timelineService.getPosts(principal.userId(), meetingId, startDate, endDate, hashtag));
    }

    @PostMapping
    public ApiResponse<PostIdResponse> createPost(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @Valid @ModelAttribute PostForm form
    ) {
        return ApiResponse.success(timelineService.createPost(principal.userId(), meetingId, form), "게시물이 작성되었습니다.");
    }

    @PatchMapping("/{postId}")
    public ApiResponse<Void> updatePost(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @PathVariable Long postId,
            @Valid @ModelAttribute PostForm form
    ) {
        timelineService.updatePost(principal.userId(), meetingId, postId, form);
        return ApiResponse.success(null, "게시물이 수정되었습니다.");
    }

    @DeleteMapping("/{postId}")
    public ApiResponse<Void> deletePost(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @PathVariable Long postId
    ) {
        timelineService.deletePost(principal.userId(), meetingId, postId);
        return ApiResponse.success(null, "게시물이 삭제되었습니다.");
    }

    @GetMapping("/{postId}/comments")
    public ApiResponse<List<CommentItem>> getComments(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @PathVariable Long postId
    ) {
        return ApiResponse.success(timelineService.getComments(principal.userId(), meetingId, postId));
    }

    @PostMapping("/{postId}/comments")
    public ApiResponse<Void> addComment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @PathVariable Long postId,
            @Valid @RequestBody CommentRequest request
    ) {
        timelineService.addComment(principal.userId(), meetingId, postId, request.content());
        return ApiResponse.success(null, "댓글이 등록되었습니다.");
    }

    @PatchMapping("/{postId}/comments/{commentId}")
    public ApiResponse<Void> updateComment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @PathVariable Long postId,
            @PathVariable Long commentId,
            @Valid @RequestBody CommentRequest request
    ) {
        timelineService.updateComment(principal.userId(), meetingId, postId, commentId, request.content());
        return ApiResponse.success(null, "댓글이 수정되었습니다.");
    }

    @DeleteMapping("/{postId}/comments/{commentId}")
    public ApiResponse<Void> deleteComment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long meetingId,
            @PathVariable Long postId,
            @PathVariable Long commentId
    ) {
        timelineService.deleteComment(principal.userId(), meetingId, postId, commentId);
        return ApiResponse.success(null, "댓글이 삭제되었습니다.");
    }
}
