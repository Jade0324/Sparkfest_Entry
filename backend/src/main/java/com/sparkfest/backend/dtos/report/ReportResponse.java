package com.sparkfest.backend.dtos.report;

import com.sparkfest.backend.dtos.child.ChildResponse;
import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** The parent corner's weekly report. */
@Builder
public record ReportResponse(
        ChildResponse child,
        LocalDate from,
        LocalDate to,
        int minutes,
        int sessions,
        int attempts,
        int wordsPracticed,
        BigDecimal avgScore,
        /** Average score in the period before, for "up / down" comparisons. */
        BigDecimal prevAvgScore,
        int daysPracticed,
        int currentStreak,
        long totalStars,
        String tier,
        int wordsMastered,
        int totalWords,
        List<Day> days,
        List<String> newlyMastered,
        List<Sound> sounds,
        List<WordScore> strongest,
        List<WordScore> needsWork) {

    public record Day(LocalDate date, String label, int minutes, int attempts, int words) {
    }

    /** status: STRONG (latest ≥ 80) · WORKING (≥ 60) · PRACTICE (< 60) · NEW (not tried yet). */
    public record Sound(String phoneme, String status, BigDecimal avgScore, List<String> words) {
    }

    public record WordScore(Long exerciseId, String word, String emoji, BigDecimal latestScore, String status) {
    }
}
