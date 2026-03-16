package com.backend.domain.card.repository;

import com.backend.domain.card.entity.UserCard;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserCardRepository extends JpaRepository<UserCard, Long> {

    List<UserCard> findAllByUserUserIdAndStatusOrderByCreatedAtDesc(Long userId, String status);

    Optional<UserCard> findByCardNoAndUserUserIdAndStatus(String cardNo, Long userId, String status);

    Optional<UserCard> findByCardNoAndStatus(String cardNo, String status);

    boolean existsByCardNoAndStatus(String cardNo, String status);
}
