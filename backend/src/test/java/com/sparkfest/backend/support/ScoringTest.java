package com.sparkfest.backend.support;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class ScoringTest {

    @Test
    void exactMatchScoresHundredIgnoringCaseAndPunctuation() {
        assertEquals(0, new BigDecimal("100.00").compareTo(Scoring.similarity("The bird is in the tree!", "the bird is in the tree")));
    }

    @Test
    void singleWordTargetMatchesBestWordInUtterance() {
        assertEquals(0, new BigDecimal("100.00").compareTo(Scoring.similarity("um a dog", "Dog")));
    }

    @Test
    void wrongWordScoresLow() {
        assertTrue(Scoring.similarity("banana", "bird").compareTo(new BigDecimal("40")) < 0);
    }

    @Test
    void accentsAreIgnoredForTagalog() {
        assertEquals(0, new BigDecimal("100.00").compareTo(Scoring.similarity("Tumatakbó ang aso", "tumatakbo ang aso")));
    }

    @Test
    void blankTranscriptScoresZero() {
        assertEquals(0, BigDecimal.ZERO.compareTo(Scoring.similarity("  ", "cat")));
    }

    @Test
    void passThresholdIsSeventy() {
        assertTrue(Scoring.passed(new BigDecimal("70")));
        assertFalse(Scoring.passed(new BigDecimal("69.99")));
        assertFalse(Scoring.passed(null));
    }

    @Test
    void starsByMeanScore() {
        assertEquals(0, Scoring.stars(new BigDecimal("95"), 0));
        assertEquals(3, Scoring.stars(new BigDecimal("90"), 3));
        assertEquals(2, Scoring.stars(new BigDecimal("75"), 3));
        assertEquals(1, Scoring.stars(new BigDecimal("40"), 3));
    }

    @Test
    void priorityBands() {
        assertEquals("HIGH", Scoring.priority(null));
        assertEquals("HIGH", Scoring.priority(new BigDecimal("59")));
        assertEquals("MEDIUM", Scoring.priority(new BigDecimal("79")));
        assertEquals("LOW", Scoring.priority(new BigDecimal("80")));
    }

    @Test
    void tierProgression() {
        Scoring.TierProgress start = Scoring.tierFor(0);
        assertEquals(1, start.current().level());
        assertEquals(0, start.progressPct());

        Scoring.TierProgress mid = Scoring.tierFor(5);
        assertEquals(2, mid.current().level());
        assertEquals("Flyer", mid.next().name());
        assertEquals(40, mid.progressPct());

        Scoring.TierProgress top = Scoring.tierFor(99);
        assertNull(top.next());
        assertEquals(100, top.progressPct());
    }

    @Test
    void streakCountsBackFromTodayOrYesterday() {
        LocalDate today = LocalDate.of(2026, 12, 1);
        Set<LocalDate> days = Set.of(today.minusDays(1), today.minusDays(2), today.minusDays(4));
        assertEquals(2, Scoring.currentStreak(days, today));                         // not yet today
        assertEquals(3, Scoring.currentStreak(Set.of(today, today.minusDays(1), today.minusDays(2)), today));
        assertEquals(0, Scoring.currentStreak(Set.of(today.minusDays(3)), today));   // broken
    }

    @Test
    void bestStreakFindsLongestRun() {
        LocalDate d = LocalDate.of(2026, 11, 1);
        assertEquals(3, Scoring.bestStreak(List.of(d, d.plusDays(1), d.plusDays(2), d.plusDays(5), d.plusDays(6))));
        assertEquals(0, Scoring.bestStreak(List.of()));
    }
}
