package com.backend.global.ssafy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.StreamUtils;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

@Slf4j
@Component
@RequiredArgsConstructor
public class SsafyApiClient {

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HHmmss");

    private final RestClient ssafyRestClient;
    private final ObjectMapper objectMapper;
    private final SsafyProperties ssafyProperties;

    public SsafyMemberResponse registerMember(String email) {
        return postForObject("/member", new SsafyMemberRequest(ssafyProperties.apiKey(), email), SsafyMemberResponse.class);
    }

    public SsafyMemberResponse searchMember(String email) {
        return postForObject("/member/search", new SsafyMemberRequest(ssafyProperties.apiKey(), email), SsafyMemberResponse.class);
    }

    public AccountAuthSendResponse sendAccountAuth(String userKey, String bankCode, String accountNo, String authText) {
        JsonNode root = postForNode("/edu/accountAuth/openAccountAuth", withHeader("openAccountAuth", userKey, Map.of(
                "bankCode", bankCode,
                "accountNo", accountNo,
                "authText", authText
        )));
        JsonNode rec = getRecNode(root);
        return new AccountAuthSendResponse(
                firstText(rec, "authCode"),
                firstText(rec, "transactionUniqueNo", "Header.institutionTransactionUniqueNo")
        );
    }

    public void confirmAccountAuth(String userKey, String bankCode, String accountNo, String authCode, String authText) {
        postForNode("/edu/accountAuth/checkAuthCode", withHeader("checkAuthCode", userKey, Map.of(
                "bankCode", bankCode,
                "accountNo", accountNo,
                "authCode", authCode,
                "authText", authText
        )));
    }

    public void deposit(String userKey, String accountNo, Long amount, String transactionSummary) {
        postForNode("/edu/demandDeposit/updateDemandDepositAccountDeposit", withHeader("updateDemandDepositAccountDeposit", userKey, Map.of(
                "accountNo", accountNo,
                "transactionBalance", amount,
                "transactionSummary", transactionSummary
        )));
    }

    public TransferResult transfer(String userKey, String withdrawalAccountNo, String depositBankCode, String depositAccountNo, Long amount, String transactionSummary) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("withdrawalAccountNo", withdrawalAccountNo != null ? withdrawalAccountNo : "");
        body.put("depositBankCode", depositBankCode != null ? depositBankCode : "001");
        body.put("depositAccountNo", depositAccountNo != null ? depositAccountNo : "");
        body.put("transactionBalance", amount != null ? amount : 0L);
        body.put("transactionSummary", transactionSummary != null ? transactionSummary : "");

        JsonNode root = postForNode("/edu/demandDeposit/updateDemandDepositAccountTransfer", withHeader("updateDemandDepositAccountTransfer", userKey, body));
        JsonNode rec = getRecNode(root);
        return new TransferResult(
                firstText(rec, "transactionUniqueNo", "Header.institutionTransactionUniqueNo"),
                firstTextOrDefault(rec, DATE_FORMAT.format(LocalDateTime.now()), "transactionDate"),
                firstTextOrDefault(rec, TIME_FORMAT.format(LocalDateTime.now()), "transactionTime"),
                amount,
                firstLong(rec, "withdrawalAccountAfterBalance", "transactionAfterBalance", "withdrawalAccountBalance", "accountBalance", "afterBalance", "balance"),
                transactionSummary
        );
    }

    public CardRegistrationResult registerCard(String userKey, String cardNo, String cvc, String withdrawalAccountNo) {
        JsonNode root = postForNode("/createCard", withHeader("createCard", userKey, Map.of(
                "cardNo", cardNo,
                "cvc", cvc,
                "withdrawalAccountNo", withdrawalAccountNo
        )));
        JsonNode rec = getRecNode(root);
        return new CardRegistrationResult(
                firstTextOrDefault(rec, cardNo, "cardNo", "REC.cardNo"),
                firstTextOrDefault(rec, "SSAFY 체크카드", "cardName", "REC.cardName"),
                firstTextOrDefault(rec, "SSAFY 카드", "cardIssuerName", "REC.cardIssuerName"),
                firstTextOrDefault(rec, "20991231", "cardExpiryDate", "REC.cardExpiryDate")
        );
    }

    public CardPaymentResult payCard(String userKey, String cardNo, Long amount, String merchantName) {
        JsonNode root = postForNode("/createCardPayment", withHeader("createCardPayment", userKey, Map.of(
                "cardNo", cardNo,
                "paymentBalance", amount,
                "merchantName", merchantName
        )));
        JsonNode rec = getRecNode(root);
        return new CardPaymentResult(
                firstTextOrDefault(rec, "PAY" + System.nanoTime(), "paymentUniqueNo", "REC.paymentUniqueNo"),
                firstTextOrDefault(rec, DATE_FORMAT.format(LocalDateTime.now()), "transactionDate", "REC.transactionDate"),
                firstTextOrDefault(rec, TIME_FORMAT.format(LocalDateTime.now()), "transactionTime", "REC.transactionTime"),
                amount,
                firstTextOrDefault(rec, "MERCHANT", "merchantId", "REC.merchantId"),
                firstTextOrDefault(rec, merchantName, "merchantName", "REC.merchantName"),
                firstTextOrDefault(rec, "ETC", "categoryId", "REC.categoryId"),
                firstTextOrDefault(rec, "기타", "categoryName", "REC.categoryName")
        );
    }

    public void cancelCardPayment(String userKey, String paymentUniqueNo) {
        postForNode("/cancelCardPayment", withHeader("cancelCardPayment", userKey, Map.of("paymentUniqueNo", paymentUniqueNo)));
    }

    public Long fetchBalance(String userKey, String accountNo) {
        JsonNode root = postForNode("/edu/demandDeposit/inquireDemandDepositAccountBalance", withHeader("inquireDemandDepositAccountBalance", userKey, Map.of(
                "accountNo", accountNo
        )));
        JsonNode rec = getRecNode(root);
        return firstLong(rec, "accountBalance");
    }

    private JsonNode getRecNode(JsonNode root) {
        JsonNode rec = root.path("REC");
        if (rec.isArray() && !rec.isEmpty()) {
            return rec.get(0);
        }
        return rec.isMissingNode() ? root : rec;
    }

    public List<TransactionHistoryItem> inquireTransactionHistoryList(
            String userKey,
            String accountNo,
            String startDate,
            String endDate,
            String transactionType,
            String orderByType
    ) {
        JsonNode root = postForNode("/edu/demandDeposit/inquireTransactionHistoryList", withHeader("inquireTransactionHistoryList", userKey, Map.of(
                "accountNo", accountNo,
                "startDate", startDate,
                "endDate", endDate,
                "transactionType", transactionType,
                "orderByType", orderByType
        )));
        JsonNode listNode = read(root, "REC.list");
        if (listNode == null || !listNode.isArray()) {
            return List.of();
        }
        return java.util.stream.StreamSupport.stream(listNode.spliterator(), false)
                .map(item -> new TransactionHistoryItem(
                        firstText(item, "transactionUniqueNo"),
                        firstText(item, "transactionDate"),
                        firstText(item, "transactionTime"),
                        firstText(item, "transactionType"),
                        firstText(item, "transactionAccountNo"),
                        firstLong(item, "transactionBalance"),
                        firstLong(item, "transactionAfterBalance"),
                        firstText(item, "transactionSummary")
                ))
                .toList();
    }

    public List<DemandDepositAccountItem> inquireDemandDepositAccountList(String userKey) {
        JsonNode root = postForNode("/edu/demandDeposit/inquireDemandDepositAccountList", withHeader("inquireDemandDepositAccountList", userKey, Map.of()));
        log.info("inquireDemandDepositAccountList response: {}", root);
        JsonNode listNode = read(root, "REC.list");
        if (listNode == null || !listNode.isArray()) {
            listNode = read(root, "REC"); // REC 자체가 배열인 경우 대비
        }
        if (listNode == null || !listNode.isArray()) {
            return List.of();
        }
        return java.util.stream.StreamSupport.stream(listNode.spliterator(), false)
                .map(item -> new DemandDepositAccountItem(
                        firstText(item, "accountNo"),
                        firstText(item, "bankCode"),
                        firstText(item, "bankName"),
                        firstText(item, "accountName"),
                        firstLong(item, "accountBalance"),
                        firstText(item, "accountExpiryDate")
                ))
                .toList();
    }

    public String createDemandDepositAccount(String userKey, String accountTypeId) {
        JsonNode root = postForNode("/edu/demandDeposit/createDemandDepositAccount", withHeader("createDemandDepositAccount", userKey, Map.of(
                "accountTypeUniqueNo", accountTypeId
        )));
        log.info("createDemandDepositAccount response: {}", root);
        return root.path("REC").path("accountNo").asText();
    }

    private <T> T postForObject(String path, Object body, Class<T> responseType) {
        JsonNode root = postForNode(path, body);
        try {
            return objectMapper.treeToValue(root, responseType);
        } catch (IOException e) {
            throw new SsafyApiException("IO_ERROR", "SSAFY 응답 변환에 실패했습니다.");
        }
    }

    private JsonNode postForNode(String path, Object body) {
        try {
            return ssafyRestClient.post()
                    .uri(path)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .exchange((request, response) -> parseResponse(response.getStatusCode(), response.getBody()));
        } catch (ResourceAccessException e) {
            throw new SsafyApiException("TIMEOUT", "SSAFY API 요청 시간이 초과되었습니다.");
        }
    }

    private JsonNode parseResponse(HttpStatusCode statusCode, java.io.InputStream bodyStream) throws IOException {
        String body = StreamUtils.copyToString(bodyStream, StandardCharsets.UTF_8);
        JsonNode root = objectMapper.readTree(body);

        if (!statusCode.is2xxSuccessful()) {
            String responseCode = firstText(root, "responseCode", "Header.responseCode", "code");
            String responseMessage = firstText(root, "responseMessage", "Header.responseMessage", "message");
            log.warn("SSAFY API 호출이 실패했습니다. status={}, code={}, body={}",
                    statusCode.value(),
                    responseCode != null ? responseCode : statusCode.value(),
                    body);
            throw new SsafyApiException(
                    responseCode != null ? responseCode : String.valueOf(statusCode.value()),
                    responseMessage != null ? responseMessage : "SSAFY API 호출에 실패했습니다."
            );
        }

        String responseCode = firstText(root, "Header.responseCode", "responseCode", "code");
        if (responseCode == null) {
            return root;
        }

        if (!"H0000".equalsIgnoreCase(responseCode)) {
            String responseMessage = firstText(root, "Header.responseMessage", "responseMessage", "message");
            log.warn("SSAFY API 응답 코드가 비정상입니다. status={}, code={}, body={}",
                    statusCode.value(),
                    responseCode,
                    body);
            throw new SsafyApiException(
                    responseCode,
                    responseMessage != null ? responseMessage : "SSAFY API 오류가 발생했습니다."
            );
        }

        return root;
    }

    private Map<String, Object> withHeader(String apiName, String userKey, Map<String, Object> body) {
        LocalDateTime now = LocalDateTime.now();
        Map<String, Object> header = new LinkedHashMap<>();
        header.put("apiName", apiName);
        header.put("transmissionDate", now.format(DATE_FORMAT));
        header.put("transmissionTime", now.format(TIME_FORMAT));
        header.put("institutionCode", "00100");
        header.put("fintechAppNo", "001");
        header.put("apiServiceCode", apiName);
        header.put("institutionTransactionUniqueNo", generateInstitutionTransactionUniqueNo(now));
        header.put("apiKey", ssafyProperties.apiKey());
        header.put("userKey", userKey != null ? userKey : "");

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("Header", header);
        payload.putAll(body);
        return payload;
    }

    private String generateInstitutionTransactionUniqueNo(LocalDateTime now) {
        return now.format(DATE_FORMAT)
                + now.format(TIME_FORMAT)
                + String.format("%06d", ThreadLocalRandom.current().nextInt(0, 1_000_000));
    }

    private String firstText(JsonNode root, String... keys) {
        for (String key : keys) {
            JsonNode node = read(root, key);
            if (node != null && !node.isMissingNode() && node.isValueNode() && !node.asText().isBlank()) {
                return node.asText();
            }
        }
        return null;
    }

    private String firstTextOrDefault(JsonNode root, String defaultValue, String... keys) {
        String value = firstText(root, keys);
        return value != null ? value : defaultValue;
    }

    private Long firstLong(JsonNode root, String... keys) {
        for (String key : keys) {
            JsonNode node = read(root, key);
            if (node != null && node.isValueNode()) {
                return node.asLong();
            }
        }
        return 0L;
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

    public record AccountAuthSendResponse(
            String authCode,
            String transactionUniqueNo
    ) {
    }

    public record TransferResult(
            String transactionUniqueNo,
            String transactionDate,
            String transactionTime,
            Long transactionBalance,
            Long transactionAfterBalance,
            String transactionSummary
    ) {
    }

    public record CardRegistrationResult(
            String cardNo,
            String cardName,
            String issuerName,
            String expiryDate
    ) {
    }

    public record CardPaymentResult(
            String paymentUniqueNo,
            String transactionDate,
            String transactionTime,
            Long amount,
            String merchantId,
            String merchantName,
            String categoryId,
            String categoryName
    ) {
    }

    public record TransactionHistoryItem(
            String transactionUniqueNo,
            String transactionDate,
            String transactionTime,
            String transactionType,
            String transactionAccountNo,
            Long transactionBalance,
            Long transactionAfterBalance,
            String transactionSummary
    ) {
    }

    public record DemandDepositAccountItem(
            String accountNo,
            String bankCode,
            String bankName,
            String accountName,
            Long accountBalance,
            String accountExpiryDate
    ) {
    }
}
