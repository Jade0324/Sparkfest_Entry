package com.sparkfest.backend.dtos.dashboard;

import com.sparkfest.backend.dtos.child.ChildResponse;
import com.sparkfest.backend.dtos.rewards.TodayResponse;
import com.sparkfest.backend.dtos.session.SessionSummaryResponse;
import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Builder
public record DashboardResponse(
        ChildResponse child,
        long totalSessions,
        long completedSessions,
        long totalAttempts,
        long passedAttempts,
        BigDecimal overallAccuracy,
        BigDecimal passRate,
        /** Session stars plus quest and story rewards. */
        long totalStars,
        TodayResponse today,
        int currentStreak,
        int bestStreak,
        boolean practicedToday,
        TierResponse tier,
        int wordsPracticed,
        int wordsMastered,
        int totalWords,
        List<DayActivity> weeklyActivity,
        List<TrendPoint> accuracyTrend,
        List<CategoryProgress> categories,
        List<SessionSummaryResponse> recentSessions) {

    public record TierResponse(int level, String name, String nextName, Integer nextUnlockAt,
            int masteredWords, int progressPct) {
    }

    public record DayActivity(LocalDate date, String dayLabel, long attempts, long passed) {
    }

    public record TrendPoint(Long sessionId, LocalDate date, BigDecimal score, short stars) {
    }

    public record CategoryProgress(String category, int total, int practiced, int mastered) {
    }
}
