package com.sparkfest.backend.repositories;

import com.sparkfest.backend.models.Session;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface SessionRepository extends JpaRepository<Session, Long> {

    long countByChildId(Long childId);

    long countByChildIdAndStatus(Long childId, Session.SessionStatus status);

    List<Session> findByChildIdAndStatusIn(Long childId, Collection<Session.SessionStatus> statuses);

    /** Most recent sessions that were not abandoned. */
    @Query("SELECT s FROM Session s WHERE s.childId = :childId AND s.status <> :excluded "
            + "ORDER BY s.startedAt DESC, s.id DESC")
    List<Session> findRecentByChildId(@Param("childId") Long childId,
            @Param("excluded") Session.SessionStatus excluded, Pageable pageable);

    @Query("SELECT COALESCE(SUM(s.stars), 0) FROM Session s "
            + "WHERE s.childId = :childId AND s.status = :status")
    long sumStarsByChildId(@Param("childId") Long childId,
            @Param("status") Session.SessionStatus status);

    @Modifying
    @Query("UPDATE Session s SET s.status = :cancelled, s.completedAt = CURRENT_TIMESTAMP "
            + "WHERE s.status = :open AND s.startedAt < :before")
    int cancelStale(@Param("open") Session.SessionStatus open,
            @Param("cancelled") Session.SessionStatus cancelled,
            @Param("before") LocalDateTime before);

    @Modifying
    @Query("UPDATE Session s SET s.childId = :to WHERE s.childId = :from")
    int reassignChild(@Param("from") Long from, @Param("to") Long to);
}
