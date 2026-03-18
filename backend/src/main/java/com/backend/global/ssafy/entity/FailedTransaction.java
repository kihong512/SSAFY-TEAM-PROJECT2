package com.backend.global.ssafy.entity;

import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "failed_transaction")
public class FailedTransaction extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long failedTransactionId;

    @Column(nullable = false, length = 50)
    private String transactionType;

    @Lob
    @Column(nullable = false)
    private String ssafyResponse;

    @Lob
    @Column(nullable = false)
    private String requestData;

    @Column(columnDefinition = "TEXT")
    private String errorMessage;

    @Column(nullable = false)
    private int retryCount;

    @Column(nullable = false, length = 20)
    private String status;

    @Builder
    private FailedTransaction(String transactionType, String ssafyResponse, String requestData, String errorMessage) {
        this.transactionType = transactionType;
        this.ssafyResponse = ssafyResponse;
        this.requestData = requestData;
        this.errorMessage = errorMessage;
        this.retryCount = 0;
        this.status = "PENDING";
    }

    public static FailedTransaction create(String transactionType, String ssafyResponse, String requestData, String errorMessage) {
        return FailedTransaction.builder()
                .transactionType(transactionType)
                .ssafyResponse(ssafyResponse)
                .requestData(requestData)
                .errorMessage(errorMessage)
                .build();
    }

    public void increaseRetryCount() {
        this.retryCount += 1;
    }

    public void markResolved() {
        this.status = "RESOLVED";
    }

    public void markFailed() {
        this.status = "FAILED";
    }
}
