package com.backend.domain.meeting.repository;

import com.backend.domain.meeting.entity.Meeting;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MeetingRepository extends JpaRepository<Meeting, Long> {


    Optional<Meeting> findByMeetingIdAndStatusNot(Long meetingId, String status);

    Optional<Meeting> findByInviteCodeAndStatus(String inviteCode, String status);

    Optional<Meeting> findByMeetingAccountAccountIdAndStatus(Long accountId, String status);

    boolean existsByMeetingAccountAccountIdAndStatus(Long accountId, String status);

    boolean existsByMeetingAccountAccountIdAndStatusAndMeetingIdNot(Long accountId, String status, Long meetingId);

    List<Meeting> findAllByMeetingAccountAccountIdInAndStatus(List<Long> accountIds, String status);
}
