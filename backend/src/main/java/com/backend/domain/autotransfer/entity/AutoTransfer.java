package com.backend.domain.autotransfer.entity;

import com.backend.domain.user.entity.User;
import com.backend.global.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "auto_transfer")
public class AutoTransfer extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long autoTransferId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private Integer transferDay; // 1~31

    @Column(nullable = false)
    private Long amount;

    @Column(nullable = false, length = 20)
    private String status; // ACTIVE, INACTIVE

    @Column(nullable = false, length = 16)
    private String depositAccount; // 받는 계좌 (모임 계좌 등)

    @Column(nullable = false, length = 16)
    private String withdrawalAccount; // 출금 계좌

    @Builder
    private AutoTransfer(User user, Integer transferDay, Long amount, String depositAccount, String withdrawalAccount) {
        this.user = user;
        this.transferDay = transferDay;
        this.amount = amount;
        this.depositAccount = depositAccount;
        this.withdrawalAccount = withdrawalAccount;
        this.status = "ACTIVE";
    }

    public static AutoTransfer create(User user, Integer transferDay, Long amount, String depositAccount, String withdrawalAccount) {
        return AutoTransfer.builder()
                .user(user)
                .transferDay(transferDay)
                .amount(amount)
                .depositAccount(depositAccount)
                .withdrawalAccount(withdrawalAccount)
                .build();
    }

    public void updateStatus(String status) {
        this.status = status;
    }

    public void updateInfo(Integer transferDay, Long amount, String withdrawalAccount) {
        this.transferDay = transferDay;
        this.amount = amount;
        this.withdrawalAccount = withdrawalAccount;
    }
}
