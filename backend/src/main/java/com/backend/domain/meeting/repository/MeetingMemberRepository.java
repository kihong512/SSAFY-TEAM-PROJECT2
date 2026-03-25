package com.backend.domain.meeting.repository;

import com.backend.domain.meeting.entity.MeetingMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MeetingMemberRepository extends JpaRepository<MeetingMember, Long> {

    @Query("SELECT m FROM MeetingMember m WHERE m.meeting.meetingId = :meetingId AND m.user.userId = :userId")
    Optional<MeetingMember> findMembership(@Param("meetingId") Long meetingId, @Param("userId") Long userId);

    Optional<MeetingMember> findByMeetingMeetingIdAndUserUserIdAndStatus(Long meetingId, Long userId, String status);

    boolean existsByMeetingMeetingIdAndUserUserIdAndStatus(Long meetingId, Long userId, String status);

    List<MeetingMember> findAllByUserUserIdAndStatusOrderByCreatedAtDesc(Long userId, String status);

    List<MeetingMember> findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(Long meetingId, String status);
}
