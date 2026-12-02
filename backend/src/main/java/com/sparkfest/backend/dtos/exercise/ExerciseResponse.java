package com.sparkfest.backend.dtos.exercise;

import com.sparkfest.backend.models.Language;
import lombok.Builder;

import java.util.List;

@Builder
public record ExerciseResponse(
        Long id,
        /** English target word (stable identifier for humans). */
        String targetWord,
        /** Tagalog word. */
        String nativeWord,
        /** The word in the requested language. */
        String word,
        /** {@code word} split into parts for hints, e.g. "Ba·na·na". */
        String syllables,
        Language language,
        String category,
        String emoji,
        Short difficulty,
        String phonemeFocus,
        String instructions,
        boolean active,
        List<LevelResponse> levels) {
}
