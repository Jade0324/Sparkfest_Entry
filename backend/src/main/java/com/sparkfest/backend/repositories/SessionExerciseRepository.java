package com.sparkfest.backend.repositories;

import com.sparkfest.backend.models.SessionExercise;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface SessionExerciseRepository extends JpaRepository<SessionExercise, Long> {

    /** Session plans (with exercises) for several sessions in one query. */
    @Query("SELECT se FROM SessionExercise se JOIN FETCH se.exercise "
            + "WHERE se.session.id IN :sessionIds ORDER BY se.session.id, se.sequenceOrder")
    List<SessionExercise> findBySessionIds(@Param("sessionIds") Collection<Long> sessionIds);
}
