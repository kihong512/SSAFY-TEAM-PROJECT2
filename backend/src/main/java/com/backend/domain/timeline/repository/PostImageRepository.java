package com.backend.domain.timeline.repository;

import com.backend.domain.timeline.entity.PostImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PostImageRepository extends JpaRepository<PostImage, Long> {

    List<PostImage> findAllByPostPostIdOrderBySortOrderAsc(Long postId);

    void deleteAllByPostPostId(Long postId);
}
