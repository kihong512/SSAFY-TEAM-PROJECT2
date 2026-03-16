package com.backend.domain.card.repository;

import com.backend.domain.card.entity.CardPayment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CardPaymentRepository extends JpaRepository<CardPayment, Long> {

    Optional<CardPayment> findByTransactionUniqueNo(String transactionUniqueNo);

    List<CardPayment> findTop2ByMeetingMeetingIdAndStatusOrderByCreatedAtDesc(Long meetingId, String status);
}
