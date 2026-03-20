package com.backend.domain.account.service;

import com.backend.domain.user.event.UserRegisteredEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class AccountEventListener {

    private final AccountService accountService;

    @EventListener
    public void onUserRegistered(UserRegisteredEvent event) {
        accountService.syncUserAccounts(event.getUserId(), event.getUserKey());
    }
}
