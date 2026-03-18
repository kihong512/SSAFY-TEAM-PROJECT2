package com.backend.global.scheduler;

import com.backend.domain.account.service.AccountService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AccountSyncScheduler {

    private final AccountService accountService;

    @Scheduled(cron = "0 */30 * * * *")
    public void syncBalances() {
        accountService.syncMeetingBalances();
    }
}
