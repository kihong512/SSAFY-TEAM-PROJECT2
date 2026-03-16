package com.backend.support.web;

import com.backend.support.json.TestJsonUtils;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static com.backend.support.security.TestAuthRequestPostProcessors.authenticatedUser;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

public final class TestRequestBuilders {

    private TestRequestBuilders() {
    }

    public static MockHttpServletRequestBuilder authenticatedGet(String urlTemplate, Object... uriVariables) {
        return get(urlTemplate, uriVariables).with(authenticatedUser());
    }

    public static MockHttpServletRequestBuilder authenticatedDelete(String urlTemplate, Object... uriVariables) {
        return delete(urlTemplate, uriVariables)
                .with(authenticatedUser())
                .with(SecurityMockMvcRequestPostProcessors.csrf());
    }

    public static MockHttpServletRequestBuilder authenticatedJsonPost(String urlTemplate, ObjectMapperHolder objectMapperHolder, Object body, Object... uriVariables) {
        return post(urlTemplate, uriVariables)
                .with(authenticatedUser())
                .with(SecurityMockMvcRequestPostProcessors.csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(TestJsonUtils.toJson(objectMapperHolder.objectMapper(), body));
    }

    public static MockHttpServletRequestBuilder authenticatedJsonPatch(String urlTemplate, ObjectMapperHolder objectMapperHolder, Object body, Object... uriVariables) {
        return patch(urlTemplate, uriVariables)
                .with(authenticatedUser())
                .with(SecurityMockMvcRequestPostProcessors.csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(TestJsonUtils.toJson(objectMapperHolder.objectMapper(), body));
    }

    public static MockMultipartHttpServletRequestBuilder authenticatedMultipart(String urlTemplate, Object... uriVariables) {
        MockMultipartHttpServletRequestBuilder builder = multipart(urlTemplate, uriVariables);
        builder.with(authenticatedUser());
        builder.with(SecurityMockMvcRequestPostProcessors.csrf());
        return builder;
    }

    public static MockMultipartHttpServletRequestBuilder authenticatedMultipartPatch(String urlTemplate, Object... uriVariables) {
        MockMultipartHttpServletRequestBuilder builder = authenticatedMultipart(urlTemplate, uriVariables);
        RequestPostProcessor patchMethod = request -> {
            request.setMethod("PATCH");
            return request;
        };
        builder.with(patchMethod);
        return builder;
    }

    @FunctionalInterface
    public interface ObjectMapperHolder {
        com.fasterxml.jackson.databind.ObjectMapper objectMapper();
    }
}
