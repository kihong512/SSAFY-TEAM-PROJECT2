package com.backend.global.ssafy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.util.StreamUtils;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
public class SsafyApiClient {

    private final RestClient ssafyRestClient;
    private final ObjectMapper objectMapper;
    private final SsafyProperties ssafyProperties;

    public SsafyMemberResponse registerMember(String email) {
        return postMember("/member", email);
    }

    public SsafyMemberResponse searchMember(String email) {
        return postMember("/member/search", email);
    }

    private SsafyMemberResponse postMember(String path, String email) {
        try {
            return ssafyRestClient.post()
                    .uri(path)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(new SsafyMemberRequest(ssafyProperties.apiKey(), email))
                    .exchange((request, response) -> {
                        try {
                            return handleMemberResponse(response.getStatusCode(), response.getBody());
                        } catch (IOException e) {
                            throw new SsafyApiException("IO_ERROR", "Failed to read SSAFY API response.");
                        }
                    });
        } catch (ResourceAccessException e) {
            throw new SsafyApiException("TIMEOUT", "SSAFY API request timed out.");
        }
    }

    private SsafyMemberResponse handleMemberResponse(HttpStatusCode statusCode, java.io.InputStream bodyStream) throws IOException {
        String body = StreamUtils.copyToString(bodyStream, StandardCharsets.UTF_8);
        if (statusCode.is2xxSuccessful()) {
            return objectMapper.readValue(body, SsafyMemberResponse.class);
        }

        JsonNode root = objectMapper.readTree(body);
        String code = firstText(root, "responseCode", "code", "errorCode", "Header.responseCode");
        String message = firstText(root, "responseMessage", "message", "errorMessage", "Header.responseMessage");
        throw new SsafyApiException(
                StringUtils.hasText(code) ? code : String.valueOf(statusCode.value()),
                StringUtils.hasText(message) ? message : "SSAFY API request failed."
        );
    }

    private String firstText(JsonNode root, String... keys) {
        for (String key : keys) {
            JsonNode node = read(root, key);
            if (node != null && node.isValueNode() && StringUtils.hasText(node.asText())) {
                return node.asText();
            }
        }
        return null;
    }

    private JsonNode read(JsonNode node, String dottedPath) {
        String[] parts = dottedPath.split("\\.");
        JsonNode current = node;
        for (String part : parts) {
            if (current == null) {
                return null;
            }
            current = current.get(part);
        }
        return current;
    }

    private record SsafyMemberRequest(
            String apiKey,
            String userId
    ) {
    }

    public record SsafyMemberResponse(
            String userId,
            String userName,
            String userKey
    ) {
    }
}
