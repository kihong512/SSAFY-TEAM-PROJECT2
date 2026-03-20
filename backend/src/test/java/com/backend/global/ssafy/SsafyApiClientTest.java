package com.backend.global.ssafy;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

class SsafyApiClientTest {

    private MockRestServiceServer server;
    private SsafyApiClient ssafyApiClient;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://ssafy.test");
        server = MockRestServiceServer.bindTo(builder).build();
        ssafyApiClient = new SsafyApiClient(
                builder.build(),
                new ObjectMapper(),
                new SsafyProperties("https://ssafy.test", "test-api-key", "001")
        );
    }

    @Test
    void searchMember_헤더없는_성공응답이면_회원정보를_반환한다() {
        server.expect(requestTo("https://ssafy.test/member/search"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withStatus(HttpStatus.CREATED)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("""
                                {
                                  "userId": "user@test.com",
                                  "userName": "user",
                                  "userKey": "user-key-1"
                                }
                                """));

        SsafyApiClient.SsafyMemberResponse response = ssafyApiClient.searchMember("user@test.com");

        assertThat(response.userId()).isEqualTo("user@test.com");
        assertThat(response.userName()).isEqualTo("user");
        assertThat(response.userKey()).isEqualTo("user-key-1");
    }

    @Test
    void searchMember_실패응답이면_message필드를_예외메시지로_사용한다() {
        server.expect(requestTo("https://ssafy.test/member/search"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withStatus(HttpStatus.BAD_REQUEST)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("""
                                {
                                  "code": "Q1001",
                                  "message": "SSAFY API 오류가 발생했습니다."
                                }
                                """));

        assertThatThrownBy(() -> ssafyApiClient.searchMember("user@test.com"))
                .isInstanceOf(SsafyApiException.class)
                .hasMessage("SSAFY API 오류가 발생했습니다.")
                .extracting(exception -> ((SsafyApiException) exception).getCode())
                .isEqualTo("Q1001");
    }
}
