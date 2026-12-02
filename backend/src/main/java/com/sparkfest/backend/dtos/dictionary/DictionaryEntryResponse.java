package com.sparkfest.backend.dtos.dictionary;

import com.sparkfest.backend.dtos.progress.LevelProgressResponse;
import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Builder
public record DictionaryEntryResponse(
        Long exerciseId,
        String targetWord,
        String word,
        String nativeWord,
        String category,
        String emoji,
        String imageUrl,
        Short difficulty,
        String phonemeFocus,
        /** NEW (never tried) · LEARNING · MASTERED (all 3 levels passed). */
        String status,
        /** HIGH · MEDIUM · LOW practice priority, null for NEW. */
        String priority,
        int attemptCount,
        BigDecimal bestScore,
        BigDecimal latestScore,
        String latestTranscript,
        String latestFeedback,
        String latestTip,
        LocalDateTime lastAttemptedAt,
        List<LevelProgressResponse> levels) {
}
