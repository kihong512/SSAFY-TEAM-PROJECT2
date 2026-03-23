package com.backend.domain.fee.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class PayRequest {
    @NotBlank(message = "출금 계좌번호는 필수입니다.")
    private String withdrawalAccountNo;
}
