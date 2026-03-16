package com.backend.domain.autotransfer.repository;

import com.backend.domain.autotransfer.entity.AutoTransfer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AutoTransferRepository extends JpaRepository<AutoTransfer, Long> {

    List<AutoTransfer> findAllByUserUserIdAndStatusOrderByCreatedAtDesc(Long userId, String status);

    Optional<AutoTransfer> findByAutoTransferIdAndUserUserId(Long autoTransferId, Long userId);

    boolean existsByUserUserIdAndDepositAccountNoAndStatus(Long userId, String depositAccountNo, String status);

    List<AutoTransfer> findAllByStatusAndTransferDay(String status, Integer transferDay);
}
