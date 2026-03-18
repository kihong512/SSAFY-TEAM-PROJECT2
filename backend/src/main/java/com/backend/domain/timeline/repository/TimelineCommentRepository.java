package com.backend.domain.timeline.repository;

import com.backend.domain.timeline.entity.TimelineComment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TimelineCommentRepository extends JpaRepository<TimelineComment, Long> {

    List<TimelineComment> findAllByPostPostIdOrderByCreatedAtAsc(Long postId);

    Optional<TimelineComment> findByCommentIdAndPostPostId(Long commentId, Long postId);
}
