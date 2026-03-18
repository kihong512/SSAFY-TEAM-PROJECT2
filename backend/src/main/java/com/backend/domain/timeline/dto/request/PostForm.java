package com.backend.domain.timeline.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Getter
@Setter
public class PostForm {
    @NotBlank
    private String title;
    @NotBlank
    private String roadAddress;
    @NotBlank
    private String date;
    @NotBlank
    private String time;
    private String content;
    private Long spentAmount;
    private Double latitude;
    private Double longitude;
    private String address;
    private List<String> hashtags;
    private List<MultipartFile> images;
}
