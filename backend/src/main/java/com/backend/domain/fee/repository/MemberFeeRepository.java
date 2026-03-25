package com.backend.domain.fee.repository;

import com.backend.domain.fee.entity.FeeStatus;
import com.backend.domain.fee.entity.MemberFee;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface MemberFeeRepository extends JpaRepository<MemberFee, Long> {

    @Query("""
            select mf
            from MemberFee mf
            where mf.feeEvent.meeting.meetingId = :meetingId
            order by mf.createdAt desc
            """)
    List<MemberFee> findMeetingFees(Long meetingId);

    @Query("""
            select mf from MemberFee mf
            join fetch mf.meetingMember mm
            join fetch mm.user u
            join fetch mf.feeEvent fe
            join fetch fe.meeting m
            left join fetch m.meetingAccount ma
            where fe.feeEventId = :feeEventId
              and u.userId = :userId
            """)
    Optional<MemberFee> findByFeeEventFeeEventIdAndMeetingMemberUserUserId(Long feeEventId, Long userId);

    List<MemberFee> findAllByDueDateBeforeAndStatus(LocalDate dueDate, FeeStatus status);

    @Query("""
            select mf
            from MemberFee mf
            where mf.feeEvent.meeting.meetingId = :meetingId
              and mf.dueDate between :start and :end
            order by mf.createdAt desc
            """)
    List<MemberFee> findByMeetingAndDueDateRange(Long meetingId, LocalDate start, LocalDate end);

    @Modifying(flushAutomatically = true)
    @Query("""
            update MemberFee mf
            set mf.status = com.backend.domain.fee.entity.FeeStatus.PROCESSING
            where mf.memberFeeId = :memberFeeId
              and mf.status = com.backend.domain.fee.entity.FeeStatus.PENDING
            """)
    int markAsProcessing(Long memberFeeId);

    @Modifying(flushAutomatically = true)
    @Query("""
            update MemberFee mf
            set mf.status = com.backend.domain.fee.entity.FeeStatus.PENDING
            where mf.memberFeeId = :memberFeeId
              and mf.status = com.backend.domain.fee.entity.FeeStatus.PROCESSING
            """)
    void markAsPending(Long memberFeeId);
    boolean existsByFeeEventFeeEventIdAndStatus(Long feeEventId, FeeStatus status);
}
