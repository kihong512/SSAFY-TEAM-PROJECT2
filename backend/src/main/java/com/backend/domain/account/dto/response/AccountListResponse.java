package com.backend.domain.account.dto.response;

import java.util.List;

public record AccountListResponse(List<AccountItem> accounts) {
}
