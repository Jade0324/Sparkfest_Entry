package com.sparkfest.backend.repositories;

import com.sparkfest.backend.models.Language;
import com.sparkfest.backend.models.VoiceClip;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface VoiceClipRepository extends JpaRepository<VoiceClip, Long> {

    @Query("SELECT c FROM VoiceClip c JOIN FETCH c.exercise WHERE c.childId = :childId ORDER BY c.recordedAt ASC")
    List<VoiceClip> findByChildId(@Param("childId") Long childId);

    Optional<VoiceClip> findByChildIdAndExerciseIdAndLevelAndLanguageAndKind(Long childId, Long exerciseId,
            short level, Language language, VoiceClip.Kind kind);

    Optional<VoiceClip> findByIdAndChildId(Long id, Long childId);
}
