package com.backend.domain.ai.service;

import com.backend.domain.ai.dto.response.AiContentResponse;
import com.backend.global.ai.GmsAiProperties;
import com.backend.global.exception.BusinessException;
import com.backend.global.exception.ErrorCode;
import com.drew.imaging.ImageMetadataReader;
import com.drew.lang.GeoLocation;
import com.drew.metadata.Metadata;
import com.drew.metadata.exif.ExifSubIFDDirectory;
import com.drew.metadata.exif.GpsDirectory;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import javax.imageio.ImageIO;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiService {

    private static final String SYSTEM_PROMPT =
            "너는 사진을 기반으로 사실 중심의 기록형 일기를 작성하는 사람이다." +
                    "감정 표현 없이, 실제 있었던 일처럼 행동과 상황만 기록한다." +

                    "다음 사진을 분석해서 아래 단계대로 답변해줘." +

                    "1. 사진에 보이는 객관적인 요소 설명 (사람, 장소, 사물, 행동)" +
                    "2. 사진 속 상황을 구체적으로 추론 (언제, 어디서, 무엇을 했는지)" +

                    "3. 위 내용을 바탕으로 날짜가 포함된 1인칭 일기 작성" +

                    "조건: " +
                    "- 행동을 단순 요약하지 말고, 실제 상황처럼 순서대로 나열" +
                    "- '무엇을 했다'를 구체적인 행동 단위로 쪼개서 작성" +
                    "- 감정 표현 절대 금지 (예: 기분, 느낌, 편했다, 즐거웠다 등 사용 금지)" +
                    "- 오직 '행동 + 사실'만 작성" +
                    "- 장소, 음식, 행동을 최소 2개 이상 포함" +
                    "- 짧고 명확한 문장으로 작성" +
                    "- 친구에게 말하듯 자연스럽지만 웃기게 작성" +
                    "- 분량: 4~6문장";

    @Qualifier("gmsRestClient")
    private final RestClient gmsRestClient;

    private final GmsAiProperties gmsAiProperties;
    private final ObjectMapper objectMapper;

    public AiContentResponse generateTimelineContent(List<MultipartFile> images) {
        if (images == null || images.isEmpty()) {
            throw new BusinessException(ErrorCode.AI_IMAGE_REQUIRED);
        }

        List<ExifMeta> exifList = images.stream()
                .map(this::extractExif)
                .toList();

        // 1차: vision(이미지 포함) 시도
        try {
            List<Object> contentParts = buildContentParts(images, exifList);
            return parseResponse(callGms(buildRequestBody(contentParts)));
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.warn("vision 요청 실패, 텍스트 전용으로 재시도: {}", e.getMessage());
        }

        // 2차 fallback: 텍스트 전용
        try {
            List<Object> textOnly = List.of(Map.of("type", "text", "text", buildPrompt(exifList)));
            return parseResponse(callGms(buildRequestBody(textOnly)));
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("GMS AI API 호출 실패", e);
            throw new BusinessException(ErrorCode.AI_API_ERROR);
        }
    }

    private String callGms(Map<String, Object> requestBody) {
        log.info("GMS 요청 - model: {}", gmsAiProperties.model());
        return gmsRestClient.post()
                .uri("/chat/completions")
                .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .body(String.class);
    }

    private static final int MAX_IMAGE_DIMENSION = 512;

    private List<Object> buildContentParts(List<MultipartFile> images, List<ExifMeta> exifList) {
        List<Object> parts = new ArrayList<>();

        for (MultipartFile image : images) {
            try {
                byte[] resized = resizeImage(image);
                String base64 = Base64.getEncoder().encodeToString(resized);
                parts.add(Map.of(
                        "type", "image_url",
                        "image_url", Map.of(
                                "url", "data:image/jpeg;base64," + base64,
                                "detail", "low"
                        )
                ));
            } catch (Exception e) {
                log.warn("이미지 변환 실패: {}", image.getOriginalFilename(), e);
            }
        }

        parts.add(Map.of("type", "text", "text", buildPrompt(exifList)));
        return parts;
    }

    private byte[] resizeImage(MultipartFile file) throws Exception {
        BufferedImage original = ImageIO.read(file.getInputStream());
        int w = original.getWidth();
        int h = original.getHeight();

        if (w > MAX_IMAGE_DIMENSION || h > MAX_IMAGE_DIMENSION) {
            double scale = Math.min((double) MAX_IMAGE_DIMENSION / w, (double) MAX_IMAGE_DIMENSION / h);
            w = (int) (w * scale);
            h = (int) (h * scale);
        }

        BufferedImage resized = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = resized.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(original, 0, 0, w, h, null);
        g.dispose();

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(resized, "jpg", out);
        return out.toByteArray();
    }

    private Map<String, Object> buildRequestBody(List<Object> contentParts) {
        return Map.of(
                "model", gmsAiProperties.model(),
                "messages", List.of(
                        Map.of("role", "developer", "content", SYSTEM_PROMPT),
                        Map.of("role", "user", "content", contentParts)
                ),
                "response_format", Map.of("type", "json_object")
        );
    }

    private String buildPrompt(List<ExifMeta> exifList) {
        StringBuilder sb = new StringBuilder();
        sb.append("다음 사진들을 분석해서 모임의 타임라인 글을 작성해주세요.\n\n");

        boolean hasExif = exifList.stream().anyMatch(e -> e.dateTime() != null || e.lat() != null);
        if (hasExif) {
            sb.append("[사진 메타데이터]\n");
            for (int i = 0; i < exifList.size(); i++) {
                ExifMeta e = exifList.get(i);
                if (e.dateTime() != null || e.lat() != null) {
                    sb.append("사진 ").append(i + 1).append(": ");
                    if (e.dateTime() != null) sb.append("촬영일시=").append(e.dateTime()).append(" ");
                    if (e.lat() != null) sb.append("GPS 좌표=(").append(e.lat()).append(", ").append(e.lng()).append(")");
                    sb.append("\n");
                }
            }
            sb.append("\n");
        }

        sb.append("[요구사항]\n");
        sb.append("- 3~5문장의 자연스러운 한국어 여행 일기체\n");
        sb.append("- 모임 구성원들이 함께한 순간의 감정과 분위기 중심\n");
        sb.append("- 과거형 서술\n");
        sb.append("- 관련 해시태그 3개 (#태그 형식)\n\n");
        sb.append("다음 JSON 형식으로만 응답하세요:\n");
        sb.append("{\"content\": \"작성된 일기 내용\", \"hashtags\": [\"#태그1\", \"#태그2\", \"#태그3\"]}");

        return sb.toString();
    }

    private AiContentResponse parseResponse(String responseJson) {
        try {
            JsonNode root = objectMapper.readTree(responseJson);
            String contentJson = root.path("choices").get(0).path("message").path("content").asText();
            return objectMapper.readValue(contentJson, AiContentResponse.class);
        } catch (Exception e) {
            log.error("AI 응답 파싱 실패: {}", responseJson, e);
            throw new BusinessException(ErrorCode.AI_API_ERROR);
        }
    }

    private ExifMeta extractExif(MultipartFile file) {
        try {
            Metadata metadata = ImageMetadataReader.readMetadata(file.getInputStream());

            ExifSubIFDDirectory exif = metadata.getFirstDirectoryOfType(ExifSubIFDDirectory.class);
            GpsDirectory gps = metadata.getFirstDirectoryOfType(GpsDirectory.class);

            String dateTime = exif != null
                    ? exif.getString(ExifSubIFDDirectory.TAG_DATETIME_ORIGINAL)
                    : null;

            Double lat = null;
            Double lng = null;
            if (gps != null) {
                GeoLocation geo = gps.getGeoLocation();
                if (geo != null) {
                    lat = geo.getLatitude();
                    lng = geo.getLongitude();
                }
            }

            return new ExifMeta(dateTime, lat, lng);
        } catch (Exception e) {
            log.debug("EXIF 추출 실패 (무시): {}", file.getOriginalFilename());
            return new ExifMeta(null, null, null);
        }
    }

    private record ExifMeta(String dateTime, Double lat, Double lng) {}
}
