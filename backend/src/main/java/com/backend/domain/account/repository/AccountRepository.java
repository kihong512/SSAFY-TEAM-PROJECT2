package com.backend.domain.account.repository;

import com.backend.domain.account.entity.Account;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Long> {

    List<Account> findAllByUserUserIdAndStatusOrderByCreatedAtDesc(Long userId, String status);

    Optional<Account> findByAccountIdAndStatus(Long accountId, String status);

    Optional<Account> findByAccountNoAndStatus(String accountNo, String status);

    boolean existsByAccountNoAndStatus(String accountNo, String status);

    boolean existsByUserUserIdAndStatus(Long userId, String status);

    @Query("SELECT a FROM Account a JOIN FETCH a.user WHERE a.accountId = :accountId AND a.status = :status")
    Optional<Account> findByAccountIdAndStatusWithUser(@Param("accountId") Long accountId, @Param("status") String status);

    @Query("SELECT a FROM Account a JOIN FETCH a.user WHERE a.accountNo = :accountNo AND a.status = :status")
    Optional<Account> findByAccountNoAndStatusWithUser(@Param("accountNo") String accountNo, @Param("status") String status);

    @Query("SELECT a FROM Account a JOIN FETCH a.user WHERE a.status = :status")
    List<Account> findAllByStatusWithUser(@Param("status") String status);

    @Query("SELECT a FROM Account a " +
            "WHERE a.user.userId = :userId AND a.status = :status " +
            "AND a.accountId NOT IN (SELECT m.meetingAccount.accountId FROM Meeting m WHERE m.meetingAccount IS NOT NULL) " +
            "ORDER BY a.createdAt DESC")
    List<Account> findPersonalAccounts(@Param("userId") Long userId, @Param("status") String status);
}
