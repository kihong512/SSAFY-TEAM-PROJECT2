package com.backend.domain.user.repository;

import com.backend.domain.user.entity.UserMfaBackupCode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserMfaBackupCodeRepository extends JpaRepository<UserMfaBackupCode, Long> {

    List<UserMfaBackupCode> findByUserUserIdAndUsedAtIsNull(Long userId);

    void deleteByUserUserId(Long userId);
}
