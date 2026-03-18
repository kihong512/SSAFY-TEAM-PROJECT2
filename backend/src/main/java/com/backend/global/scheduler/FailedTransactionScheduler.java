package com.backend.global.scheduler;

import com.backend.global.ssafy.SsafyRecoveryService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class FailedTransactionScheduler {

    private final SsafyRecoveryService ssafyRecoveryService;

    @Scheduled(cron = "0 */10 * * * *")
    public void processPendingTransactions() {
        ssafyRecoveryService.retryFailedTransactions();
        ssafyRecoveryService.resolvePendingTransactions();
    }
}
