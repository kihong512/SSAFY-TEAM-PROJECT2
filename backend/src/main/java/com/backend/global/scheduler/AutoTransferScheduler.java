package com.backend.global.scheduler;

import com.backend.domain.autotransfer.service.AutoTransferService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AutoTransferScheduler {

    private final AutoTransferService autoTransferService;

    @Scheduled(cron = "0 5 0 * * *")
    public void executeAutoTransfers() {
        autoTransferService.executeScheduledTransfers();
    }
}
