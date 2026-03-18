package com.backend.global.ssafy.repository;

import com.backend.global.ssafy.entity.PendingTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PendingTransactionRepository extends JpaRepository<PendingTransaction, Long> {

    List<PendingTransaction> findAllByStatusOrderByCreatedAtAsc(String status);
}
