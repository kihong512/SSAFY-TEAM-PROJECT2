package com.backend.domain.account.entity;

import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "account_product")
public class AccountProduct extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long accountProductId;

    @Column(nullable = false, unique = true, length = 50)
    private String accountProductCode; // SSAFY 상품 코드

    @Column(nullable = false, length = 3)
    private String bankCode;

    @Column(nullable = false, length = 100)
    private String accountProductName;

    @Column(length = 255)
    private String accountProductDescription;

    @Column(nullable = false, length = 20)
    private String accountProductTypeCode; // 수시입출금, 예금 등

    @Column(nullable = false, length = 50)
    private String accountProductTypeName;

    @Builder
    private AccountProduct(String accountProductCode, String bankCode, String accountProductName, String accountProductDescription, String accountProductTypeCode, String accountProductTypeName) {
        this.accountProductCode = accountProductCode;
        this.bankCode = bankCode;
        this.accountProductName = accountProductName;
        this.accountProductDescription = accountProductDescription;
        this.accountProductTypeCode = accountProductTypeCode;
        this.accountProductTypeName = accountProductTypeName;
    }

    public static AccountProduct create(String accountProductCode, String bankCode, String accountProductName, String accountProductDescription, String accountProductTypeCode, String accountProductTypeName) {
        return AccountProduct.builder()
                .accountProductCode(accountProductCode)
                .bankCode(bankCode)
                .accountProductName(accountProductName)
                .accountProductDescription(accountProductDescription)
                .accountProductTypeCode(accountProductTypeCode)
                .accountProductTypeName(accountProductTypeName)
                .build();
    }
}
