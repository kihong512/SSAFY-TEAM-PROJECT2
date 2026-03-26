package com.backend.domain.account.repository;

import com.backend.domain.account.entity.Account;
import com.backend.domain.account.entity.AccountTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface AccountTransactionRepository extends JpaRepository<AccountTransaction, Long> {

    boolean existsByAccountAndTransactionUniqueNo(Account account, String transactionUniqueNo);

    @Query("""
            select t
            from AccountTransaction t
            where t.account.accountId = :accountId
              and t.account.user.userId = :userId
              and t.transactionDate like concat(:yearMonth, '%')
              and (:transactionType is null or t.transactionType = :transactionType)
              and (:category is null or t.categoryName = :category)
            order by t.transactionDate desc, t.transactionTime desc
            """)
    List<AccountTransaction> searchUserTransactions(
            Long userId,
            Long accountId,
            String yearMonth,
            String transactionType,
            String category
    );

    @Query("""
            select t
            from AccountTransaction t
            where t.account = :account
              and t.transactionDate like concat(:yearMonth, '%')
            order by t.transactionDate desc, t.transactionTime desc
            """)
    List<AccountTransaction> findByAccountAndYearMonth(Account account, String yearMonth);
}
