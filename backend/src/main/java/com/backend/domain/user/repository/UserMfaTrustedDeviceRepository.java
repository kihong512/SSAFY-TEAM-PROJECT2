package com.backend.domain.user.repository;

import com.backend.domain.user.entity.UserMfaTrustedDevice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserMfaTrustedDeviceRepository extends JpaRepository<UserMfaTrustedDevice, Long> {

    List<UserMfaTrustedDevice> findByUserUserId(Long userId);

    Optional<UserMfaTrustedDevice> findByUserUserIdAndTokenHash(Long userId, String tokenHash);

    void deleteByUserUserId(Long userId);
}
