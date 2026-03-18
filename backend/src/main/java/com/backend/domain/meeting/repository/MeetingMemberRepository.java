package com.backend.domain.meeting.repository;

import com.backend.domain.meeting.entity.MeetingMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MeetingMemberRepository extends JpaRepository<MeetingMember, Long> {

    Optional<MeetingMember> findByMeetingMeetingIdAndUserUserIdAndStatus(Long meetingId, Long userId, String status);

    boolean existsByMeetingMeetingIdAndUserUserIdAndStatus(Long meetingId, Long userId, String status);

    List<MeetingMember> findAllByUserUserIdAndStatusOrderByCreatedAtDesc(Long userId, String status);

    List<MeetingMember> findAllByMeetingMeetingIdAndStatusOrderByCreatedAtAsc(Long meetingId, String status);
}
