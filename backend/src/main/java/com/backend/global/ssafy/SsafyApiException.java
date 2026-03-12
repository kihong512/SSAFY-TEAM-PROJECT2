package com.backend.global.ssafy;

public class SsafyApiException extends RuntimeException {

    private final String code;

    public SsafyApiException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
