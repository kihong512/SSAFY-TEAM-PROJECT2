package com.backend.domain.timeline.repository;

import com.backend.domain.timeline.entity.TimelinePost;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TimelinePostRepository extends JpaRepository<TimelinePost, Long> {

    @Query("""
            select distinct p
            from TimelinePost p
            left join fetch p.hashtags h
            where p.meeting.meetingId = :meetingId
              and (:startAt is null or p.postDate >= :startAt)
              and (:endAt is null or p.postDate <= :endAt)
            order by p.postDate desc
            """)
    List<TimelinePost> searchPosts(Long meetingId, LocalDateTime startAt, LocalDateTime endAt);

    Optional<TimelinePost> findByPostIdAndMeetingMeetingId(Long postId, Long meetingId);

    Optional<TimelinePost> findByMeetingMeetingIdAndTransactionUniqueNo(Long meetingId, String transactionUniqueNo);

    List<TimelinePost> findAllByMeetingMeetingIdAndTransactionUniqueNoIn(
            Long meetingId,
            Collection<String> transactionUniqueNos
    );

    List<TimelinePost> findTop2ByMeetingMeetingIdOrderByCreatedAtDesc(Long meetingId);
}
