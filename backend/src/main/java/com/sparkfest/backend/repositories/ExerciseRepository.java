package com.sparkfest.backend.repositories;

import com.sparkfest.backend.models.Exercise;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ExerciseRepository extends JpaRepository<Exercise, Long> {

    /** Active exercises, optionally filtered by category and/or difficulty. */
    @Query("SELECT e FROM Exercise e WHERE e.isActive = true "
            + "AND (:category IS NULL OR e.category = :category) "
            + "AND (:difficulty IS NULL OR e.difficulty = :difficulty)")
    Page<Exercise> search(@Param("category") String category,
            @Param("difficulty") Short difficulty, Pageable pageable);

    /** All active exercises with translations loaded (one query). */
    @Query("SELECT DISTINCT e FROM Exercise e LEFT JOIN FETCH e.translations "
            + "WHERE e.isActive = true ORDER BY e.difficulty ASC, e.targetWord ASC")
    List<Exercise> findAllActiveWithTranslations();

    Optional<Exercise> findFirstByTargetWordIgnoreCase(String targetWord);

    /** [category, wordCount] for active exercises. */
    @Query("SELECT e.category, COUNT(e) FROM Exercise e "
            + "WHERE e.category IS NOT NULL AND e.isActive = true "
            + "GROUP BY e.category ORDER BY e.category ASC")
    List<Object[]> countByCategory();
}
