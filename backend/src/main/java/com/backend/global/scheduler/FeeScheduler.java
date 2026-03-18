package com.backend.global.scheduler;

import com.backend.domain.fee.service.FeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class FeeScheduler {

    private final FeeService feeService;

    @Scheduled(cron = "0 0 1 * * *")
    public void applyOverdueInterest() {
        feeService.applyOverdueInterest();
    }
}
