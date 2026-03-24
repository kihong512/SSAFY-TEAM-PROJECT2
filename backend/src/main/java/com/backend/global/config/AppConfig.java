package com.backend.global.config;

import com.backend.global.ai.GmsAiProperties;
import com.backend.global.ssafy.SsafyProperties;
import com.warrenstrange.googleauth.GoogleAuthenticator;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.client.RestClient;

@Configuration
public class AppConfig {

    @Bean
    public RestClient ssafyRestClient(SsafyProperties ssafyProperties) {
        return RestClient.builder()
                .baseUrl(ssafyProperties.baseUrl())
                .build();
    }

    @Bean
    @Qualifier("gmsRestClient")
    public RestClient gmsRestClient(GmsAiProperties gmsAiProperties) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);  // 연결 10초
        factory.setReadTimeout(55_000);     // 응답 대기 55초 (프론트 60초보다 짧게)

        return RestClient.builder()
                .baseUrl(gmsAiProperties.baseUrl())
                .defaultHeader("Authorization", "Bearer " + gmsAiProperties.apiKey())
                .requestFactory(factory)
                .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public GoogleAuthenticator googleAuthenticator() {
        return new GoogleAuthenticator();
    }
}
