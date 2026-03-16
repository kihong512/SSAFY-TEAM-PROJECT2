package com.backend.domain.user.repository;

import com.backend.domain.user.entity.UserMfa;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserMfaRepository extends JpaRepository<UserMfa, Long> {

    Optional<UserMfa> findByUserUserId(Long userId);
}
