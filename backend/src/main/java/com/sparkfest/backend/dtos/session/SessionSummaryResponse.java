package com.sparkfest.backend.dtos.session;

import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Builder
public record SessionSummaryResponse(
        Long id,
        String status,
        String mode,
        /** e.g. "Bird", "Apple & Banana", "Practice for me". */
        String title,
        String emoji,
        BigDecimal totalScore,
        short stars,
        LocalDateTime startedAt,
        LocalDateTime completedAt,
        int exerciseCount,
        long attemptCount,
        /** Words whose 3rd level was passed for the first time in this session. */
        List<String> newlyMastered,
        /** Child's streak after this session (only on completion). */
        Integer currentStreak) {
}
