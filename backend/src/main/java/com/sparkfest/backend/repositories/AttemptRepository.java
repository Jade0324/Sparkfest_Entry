package com.sparkfest.backend.repositories;

import com.sparkfest.backend.models.Attempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface AttemptRepository extends JpaRepository<Attempt, Long> {

    @Query("SELECT COALESCE(MAX(a.attemptNumber), 0) FROM Attempt a "
            + "WHERE a.session.id = :sessionId AND a.exercise.id = :exerciseId")
    Short findMaxAttemptNumber(@Param("sessionId") Long sessionId,
            @Param("exerciseId") Long exerciseId);

    /** Every attempt a child has made, oldest first, with its exercise loaded. */
    @Query("SELECT a FROM Attempt a JOIN FETCH a.exercise "
            + "WHERE a.session.childId = :childId ORDER BY a.id ASC")
    List<Attempt> findAllByChildId(@Param("childId") Long childId);

    @Query("SELECT a FROM Attempt a JOIN FETCH a.exercise JOIN FETCH a.session "
            + "WHERE a.session.id = :sessionId ORDER BY a.id ASC")
    List<Attempt> findBySessionIdOrdered(@Param("sessionId") Long sessionId);

    /** [sessionId, attemptCount] for the given sessions. */
    @Query("SELECT a.session.id, COUNT(a) FROM Attempt a "
            + "WHERE a.session.id IN :sessionIds GROUP BY a.session.id")
    List<Object[]> countBySessionIds(@Param("sessionIds") Collection<Long> sessionIds);

    @Query("SELECT a FROM Attempt a JOIN FETCH a.exercise WHERE a.level IS NULL")
    List<Attempt> findWithoutLevel();
}
