package com.backend.domain.card.repository;

import com.backend.domain.card.entity.CardPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CardPaymentRepository extends JpaRepository<CardPayment, Long> {

    Optional<CardPayment> findByTransactionUniqueNo(String transactionUniqueNo);

    List<CardPayment> findTop2ByMeetingMeetingIdAndStatusOrderByCreatedAtDesc(Long meetingId, String status);

    @Query("SELECT cp FROM CardPayment cp JOIN FETCH cp.userCard uc JOIN FETCH uc.user WHERE cp.transactionUniqueNo = :transactionUniqueNo")
    Optional<CardPayment> findByTransactionUniqueNoWithUser(@Param("transactionUniqueNo") String transactionUniqueNo);
}
