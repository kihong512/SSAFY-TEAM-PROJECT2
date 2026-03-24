package com.backend.domain.ai.controller;

import com.backend.domain.ai.dto.response.AiContentResponse;
import com.backend.domain.ai.service.AiService;
import com.backend.global.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/ai")
public class AiController {

    private final AiService aiService;

    @PostMapping("/timeline-content")
    public ApiResponse<AiContentResponse> generateTimelineContent(
            @RequestParam("images") List<MultipartFile> images
    ) {
        return ApiResponse.success(aiService.generateTimelineContent(images));
    }
}
