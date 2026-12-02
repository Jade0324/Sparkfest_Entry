package com.sparkfest.backend.repositories;

import com.sparkfest.backend.models.RewardEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface RewardEventRepository extends JpaRepository<RewardEvent, Long> {

    @Query("select coalesce(sum(r.stars), 0) from RewardEvent r where r.childId = :childId")
    long sumStarsByChildId(@Param("childId") Long childId);

    boolean existsByChildIdAndTypeAndRefKey(Long childId, RewardEvent.Type type, String refKey);

    boolean existsByChildIdAndTypeAndRefKeyStartingWith(Long childId, RewardEvent.Type type, String prefix);

    List<RewardEvent> findByChildIdAndTypeOrderByCreatedAtDesc(Long childId, RewardEvent.Type type);

    List<RewardEvent> findByChildIdAndCreatedAtAfter(Long childId, LocalDateTime after);
}
