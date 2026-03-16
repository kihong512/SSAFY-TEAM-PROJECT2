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
@Table(name = "pending_transaction")
public class PendingTransaction extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long pendingTransactionId;

    @Column(nullable = false, length = 50)
    private String transactionType;

    @Lob
    @Column(nullable = false)
    private String requestData;

    @Column(nullable = false, length = 20)
    private String status;

    @Builder
    private PendingTransaction(String transactionType, String requestData, String status) {
        this.transactionType = transactionType;
        this.requestData = requestData;
        this.status = status;
    }

    public static PendingTransaction create(String transactionType, String requestData, String status) {
        return PendingTransaction.builder()
                .transactionType(transactionType)
                .requestData(requestData)
                .status(status)
                .build();
    }

    public void markResolved() {
        this.status = "RESOLVED";
    }

    public void markFailed() {
        this.status = "FAILED";
    }
}
