package com.backend.domain.card.repository;

import com.backend.domain.card.entity.UserCard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserCardRepository extends JpaRepository<UserCard, Long> {

    List<UserCard> findAllByUserUserIdAndStatusOrderByCreatedAtDesc(Long userId, String status);

    Optional<UserCard> findByCardNoAndUserUserIdAndStatus(String cardNo, Long userId, String status);

    Optional<UserCard> findByCardNoAndStatus(String cardNo, String status);

    boolean existsByCardNoAndStatus(String cardNo, String status);

    @Query("SELECT uc FROM UserCard uc JOIN FETCH uc.user WHERE uc.cardNo = :cardNo AND uc.user.userId = :userId AND uc.status = :status")
    Optional<UserCard> findByCardNoAndUserUserIdAndStatusWithUser(@Param("cardNo") String cardNo, @Param("userId") Long userId, @Param("status") String status);
}
