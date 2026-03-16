package com.backend.support.security;

import com.backend.global.auth.UserPrincipal;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.List;

public final class TestAuthRequestPostProcessors {

    private TestAuthRequestPostProcessors() {
    }

    public static RequestPostProcessor authenticatedUser() {
        return authenticatedUser(1L);
    }

    public static RequestPostProcessor authenticatedUser(Long userId) {
        UserPrincipal principal = new UserPrincipal(userId, "google", "session-" + userId);
        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                principal,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_USER"))
        );
        return SecurityMockMvcRequestPostProcessors.authentication(authentication);
    }
}
