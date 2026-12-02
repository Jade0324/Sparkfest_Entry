package com.sparkfest.backend.support;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.TreeSet;

/**
 * Every scoring rule in one place, so the backend, docs and UI never disagree.
 */
public final class Scoring {

    /** An attempt passes at or above this score. */
    public static final BigDecimal PASS_THRESHOLD = new BigDecimal("70");

    /** Dictionary priority bands on the latest score. */
    public static final BigDecimal HIGH_PRIORITY_BELOW = new BigDecimal("60");
    public static final BigDecimal MEDIUM_PRIORITY_BELOW = new BigDecimal("80");

    /** Session stars on the session's mean score. */
    public static final BigDecimal THREE_STARS_AT = new BigDecimal("90");
    public static final BigDecimal TWO_STARS_AT = new BigDecimal("70");

    /** Tiers unlock by number of mastered words (all 3 levels passed). */
    public static final List<Tier> TIERS = List.of(
            new Tier(1, "Hatchling", 0),
            new Tier(2, "Fledgling", 3),
            new Tier(3, "Flyer", 8),
            new Tier(4, "Sky Captain", 14));

    private Scoring() {
    }

    public static boolean passed(BigDecimal score) {
        return score != null && score.compareTo(PASS_THRESHOLD) >= 0;
    }

    public static String priority(BigDecimal latestScore) {
        if (latestScore == null || latestScore.compareTo(HIGH_PRIORITY_BELOW) < 0) {
            return "HIGH";
        }
        if (latestScore.compareTo(MEDIUM_PRIORITY_BELOW) < 0) {
            return "MEDIUM";
        }
        return "LOW";
    }

    /** 0 stars when nothing was attempted, otherwise 1–3 by mean score. */
    public static short stars(BigDecimal meanScore, int attemptCount) {
        if (attemptCount == 0 || meanScore == null) {
            return 0;
        }
        if (meanScore.compareTo(THREE_STARS_AT) >= 0) {
            return 3;
        }
        if (meanScore.compareTo(TWO_STARS_AT) >= 0) {
            return 2;
        }
        return 1;
    }

    // ── Text similarity ────────────────────────────────────

    /** Lower-case, strip accents and punctuation, collapse whitespace. */
    public static String normalize(String s) {
        if (s == null) {
            return "";
        }
        String n = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return n.toLowerCase(Locale.ROOT)
                .replaceAll("[^\\p{L}\\p{N}\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    public static int levenshtein(String a, String b) {
        int[] prev = new int[b.length() + 1];
        int[] cur = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) {
            prev[j] = j;
        }
        for (int i = 1; i <= a.length(); i++) {
            cur[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                cur[j] = Math.min(Math.min(cur[j - 1] + 1, prev[j] + 1), prev[j - 1] + cost);
            }
            int[] t = prev;
            prev = cur;
            cur = t;
        }
        return prev[b.length()];
    }

    /**
     * How close the transcript is to the target, 0–100. Takes the better of the
     * whole-utterance match and the best single-word match (so "a dog!" still
     * scores well for target "dog").
     */
    public static BigDecimal similarity(String transcript, String target) {
        String spoken = normalize(transcript);
        String t = normalize(target);
        if (spoken.isEmpty() || t.isEmpty()) {
            return BigDecimal.ZERO.setScale(2);
        }
        double best = ratio(spoken, t);
        if (!t.contains(" ")) {
            for (String word : spoken.split(" ")) {
                best = Math.max(best, ratio(word, t));
            }
        }
        return BigDecimal.valueOf(best * 100).setScale(2, RoundingMode.HALF_UP);
    }

    /** Whole-utterance similarity only (no best-single-word boost), 0–100. */
    public static BigDecimal strictSimilarity(String transcript, String target) {
        String spoken = normalize(transcript);
        String t = normalize(target);
        if (spoken.isEmpty() || t.isEmpty()) {
            return BigDecimal.ZERO.setScale(2);
        }
        return BigDecimal.valueOf(ratio(spoken, t) * 100).setScale(2, RoundingMode.HALF_UP);
    }

    private static double ratio(String a, String b) {
        int max = Math.max(a.length(), b.length());
        return max == 0 ? 0 : (double) (max - levenshtein(a, b)) / max;
    }

    // ── Tiers ──────────────────────────────────────────────

    public static TierProgress tierFor(int masteredWords) {
        Tier current = TIERS.get(0);
        Tier next = null;
        for (int i = 0; i < TIERS.size(); i++) {
            if (masteredWords >= TIERS.get(i).unlockAt()) {
                current = TIERS.get(i);
                next = i + 1 < TIERS.size() ? TIERS.get(i + 1) : null;
            }
        }
        int pct = 100;
        if (next != null) {
            int span = next.unlockAt() - current.unlockAt();
            pct = (int) Math.round(100.0 * (masteredWords - current.unlockAt()) / span);
        }
        return new TierProgress(current, next, masteredWords, pct);
    }

    public record Tier(int level, String name, int unlockAt) {
    }

    public record TierProgress(Tier current, Tier next, int masteredWords, int progressPct) {
    }

    // ── Streaks ────────────────────────────────────────────

    /**
     * Consecutive practice days ending today — or yesterday, so a streak is not
     * shown as broken before the child has had a chance to practise today.
     */
    public static int currentStreak(Collection<LocalDate> practiceDays, LocalDate today) {
        TreeSet<LocalDate> days = new TreeSet<>(practiceDays);
        LocalDate cursor = days.contains(today) ? today : today.minusDays(1);
        int streak = 0;
        while (days.contains(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    public static int bestStreak(Collection<LocalDate> practiceDays) {
        TreeSet<LocalDate> days = new TreeSet<>(practiceDays);
        int best = 0;
        int run = 0;
        LocalDate prev = null;
        for (LocalDate d : days) {
            run = (prev != null && prev.plusDays(1).equals(d)) ? run + 1 : 1;
            best = Math.max(best, run);
            prev = d;
        }
        return best;
    }
}
