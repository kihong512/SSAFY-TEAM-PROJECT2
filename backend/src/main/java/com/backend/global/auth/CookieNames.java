package com.backend.global.auth;

public final class CookieNames {

    public static final String ACCESS_TOKEN = "tt_access_token";
    public static final String REFRESH_TOKEN = "tt_refresh_token";
    public static final String MFA_CHALLENGE = "tt_mfa_challenge";
    public static final String TRUSTED_DEVICE = "tt_trusted_device";
    public static final String CSRF_TOKEN = "XSRF-TOKEN";
    public static final String CSRF_HEADER = "X-CSRF-TOKEN";

    private CookieNames() {
    }
}
