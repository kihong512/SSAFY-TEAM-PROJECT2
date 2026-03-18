package com.backend.domain.fee.repository;

import com.backend.domain.fee.entity.FeeEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface FeeEventRepository extends JpaRepository<FeeEvent, Long> {

    Optional<FeeEvent> findByFeeEventIdAndMeetingMeetingId(Long feeEventId, Long meetingId);
}
