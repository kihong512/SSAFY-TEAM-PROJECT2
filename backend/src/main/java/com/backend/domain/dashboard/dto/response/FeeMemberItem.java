package com.backend.domain.dashboard.dto.response;

public record FeeMemberItem(
        Long userId,
        String userName,
        String profileImg,
        String status
) {
}
