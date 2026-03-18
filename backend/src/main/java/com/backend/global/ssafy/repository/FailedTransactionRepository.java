package com.backend.global.ssafy.repository;

import com.backend.global.ssafy.entity.FailedTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FailedTransactionRepository extends JpaRepository<FailedTransaction, Long> {

    List<FailedTransaction> findAllByStatusOrderByCreatedAtAsc(String status);
}
