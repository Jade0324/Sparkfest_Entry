package com.sparkfest.backend.services;

import com.sparkfest.backend.dtos.dictionary.DictionaryEntryResponse;
import com.sparkfest.backend.dtos.dictionary.DictionaryResponse;
import com.sparkfest.backend.dtos.progress.LevelProgressResponse;
import com.sparkfest.backend.models.*;
import com.sparkfest.backend.repositories.AttemptRepository;
import com.sparkfest.backend.repositories.ExerciseRepository;
import com.sparkfest.backend.support.Scoring;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Computes a child's per-word, per-level progress in one language. The word
 * book, dashboard, tiers and "Practice for me" all read from here, so they
 * always agree on what "mastered" means: all three levels passed at least once.
 */
@Service
@RequiredArgsConstructor
public class ProgressService {

    public enum WordStatus { NEW, LEARNING, MASTERED }

    private final ExerciseRepository exerciseRepository;
    private final AttemptRepository attemptRepository;

    public record LevelStats(LevelContent content, int attempts, BigDecimal best, BigDecimal latest,
            boolean passed) {
    }

    public record WordProgress(Exercise exercise, Language language, List<Attempt> attempts,
            List<LevelStats> levels) {

        public WordStatus status() {
            if (attempts.isEmpty()) {
                return WordStatus.NEW;
            }
            return levels.stream().allMatch(LevelStats::passed) ? WordStatus.MASTERED : WordStatus.LEARNING;
        }

        public Optional<Attempt> latest() {
            return attempts.isEmpty() ? Optional.empty() : Optional.of(attempts.get(attempts.size() - 1));
        }

        public BigDecimal latestScore() {
            return latest().map(Attempt::getAccuracyScore).orElse(null);
        }

        public BigDecimal bestScore() {
            return attempts.stream().map(Attempt::getAccuracyScore).filter(Objects::nonNull)
                    .max(Comparator.naturalOrder()).orElse(null);
        }

        public String priority() {
            return attempts.isEmpty() ? null : Scoring.priority(latestScore());
        }

        public Optional<Attempt> latestWithFeedback() {
            for (int i = attempts.size() - 1; i >= 0; i--) {
                Attempt a = attempts.get(i);
                if (a.getAiFeedback() != null && !a.getAiFeedback().isBlank()) {
                    return Optional.of(a);
                }
            }
            return Optional.empty();
        }

        public LocalDateTime lastAttemptedAt() {
            return latest().map(Attempt::getRecordedAt).orElse(null);
        }
    }

    // ── Core computation ───────────────────────────────────

    /**
     * Progress for every active exercise (plus any inactive ones the child has
     * practised). {@code excludeSessionId} lets callers compute "before this session".
     */
    @Transactional(readOnly = true)
    public List<WordProgress> wordProgress(Long childId, Language language, Long excludeSessionId) {
        Language lang = Language.orDefault(language);

        Map<Long, Exercise> exercises = new LinkedHashMap<>();
        for (Exercise e : exerciseRepository.findAllActiveWithTranslations()) {
            exercises.put(e.getId(), e);
        }

        Map<Long, List<Attempt>> byExercise = new HashMap<>();
        for (Attempt a : attemptRepository.findAllByChildId(childId)) {
            if (a.effectiveLanguage() != lang) {
                continue;
            }
            if (excludeSessionId != null && excludeSessionId.equals(a.getSession().getId())) {
                continue;
            }
            exercises.putIfAbsent(a.getExercise().getId(), a.getExercise());
            byExercise.computeIfAbsent(a.getExercise().getId(), k -> new ArrayList<>()).add(a);
        }

        List<WordProgress> result = new ArrayList<>();
        for (Exercise e : exercises.values()) {
            List<Attempt> attempts = byExercise.getOrDefault(e.getId(), List.of());
            List<LevelStats> levels = new ArrayList<>(3);
            for (LevelContent content : e.levels(lang)) {
                List<Attempt> atLevel = attempts.stream()
                        .filter(a -> a.effectiveLevel() == content.level()).toList();
                BigDecimal best = atLevel.stream().map(Attempt::getAccuracyScore).filter(Objects::nonNull)
                        .max(Comparator.naturalOrder()).orElse(null);
                BigDecimal latest = atLevel.isEmpty() ? null : atLevel.get(atLevel.size() - 1).getAccuracyScore();
                boolean passed = atLevel.stream().anyMatch(a -> Boolean.TRUE.equals(a.getPassed()));
                levels.add(new LevelStats(content, atLevel.size(), best, latest, passed));
            }
            result.add(new WordProgress(e, lang, attempts, levels));
        }
        return result;
    }

    // ── Word book ──────────────────────────────────────────

    @Transactional(readOnly = true)
    public DictionaryResponse dictionary(Long childId, Language language) {
        List<WordProgress> words = wordProgress(childId, language, null);

        List<DictionaryEntryResponse> entries = words.stream()
                .sorted(dictionaryOrder())
                .map(this::toEntry)
                .toList();

        List<WordProgress> practiced = words.stream().filter(w -> w.status() != WordStatus.NEW).toList();
        BigDecimal avg = practiced.isEmpty() ? null : practiced.stream()
                .map(WordProgress::latestScore).filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(practiced.size()), 2, RoundingMode.HALF_UP);

        return DictionaryResponse.builder()
                .childId(childId)
                .language(Language.orDefault(language))
                .totalWords(words.size())
                .practicedWords(practiced.size())
                .learningWords(count(words, WordStatus.LEARNING))
                .masteredWords(count(words, WordStatus.MASTERED))
                .highPriorityCount((int) practiced.stream().filter(w -> "HIGH".equals(w.priority())).count())
                .averageScore(avg)
                .entries(entries)
                .build();
    }

    private static int count(List<WordProgress> words, WordStatus status) {
        return (int) words.stream().filter(w -> w.status() == status).count();
    }

    /** Learning words (most urgent first), then mastered, then new. */
    private static Comparator<WordProgress> dictionaryOrder() {
        return Comparator
                .comparingInt((WordProgress w) -> switch (w.status()) {
                    case LEARNING -> 0;
                    case MASTERED -> 1;
                    case NEW -> 2;
                })
                .thenComparingInt(w -> priorityRank(w.priority()))
                .thenComparing(w -> w.exercise().displayWord(w.language()), String.CASE_INSENSITIVE_ORDER);
    }

    private static int priorityRank(String priority) {
        if (priority == null) {
            return 3;
        }
        return switch (priority) {
            case "HIGH" -> 0;
            case "MEDIUM" -> 1;
            default -> 2;
        };
    }

    private DictionaryEntryResponse toEntry(WordProgress w) {
        Exercise e = w.exercise();
        Optional<Attempt> latest = w.latest();
        Optional<Attempt> withFeedback = w.latestWithFeedback();
        return DictionaryEntryResponse.builder()
                .exerciseId(e.getId())
                .targetWord(e.getTargetWord())
                .word(e.displayWord(w.language()))
                .nativeWord(e.getNativeWord())
                .category(e.getCategory())
                .emoji(e.getEmoji())
                .imageUrl(e.levelFor(w.language(), 1).imageUrl())
                .difficulty(e.getDifficulty())
                .phonemeFocus(e.getPhonemeFocus())
                .status(w.status().name())
                .priority(w.priority())
                .attemptCount(w.attempts().size())
                .bestScore(w.bestScore())
                .latestScore(w.latestScore())
                .latestTranscript(latest.map(Attempt::getTranscript).orElse(null))
                .latestFeedback(withFeedback.map(Attempt::getAiFeedback).orElse(null))
                .latestTip(withFeedback.map(Attempt::getAiTip).filter(t -> !t.isBlank()).orElse(null))
                .lastAttemptedAt(w.lastAttemptedAt())
                .levels(w.levels().stream().map(l -> new LevelProgressResponse(
                        l.content().level(), l.content().label(), l.content().text(),
                        l.attempts(), l.best(), l.latest(), l.passed())).toList())
                .build();
    }

    // ── Practice for me ────────────────────────────────────

    /**
     * Picks words for a SMART session: struggling words first (lowest latest
     * score), then new words (easiest first), then words still improving, and
     * finally mastered words for review (least recently practised).
     */
    @Transactional(readOnly = true)
    public List<Exercise> recommend(Long childId, Language language, int count, String category) {
        List<WordProgress> words = wordProgress(childId, language, null).stream()
                .filter(w -> Boolean.TRUE.equals(w.exercise().getIsActive()))
                .filter(w -> category == null || category.equalsIgnoreCase(w.exercise().getCategory()))
                .toList();

        Comparator<WordProgress> byLatestAsc = Comparator.comparing(WordProgress::latestScore,
                Comparator.nullsFirst(Comparator.naturalOrder()));

        List<WordProgress> ordered = new ArrayList<>();
        ordered.addAll(words.stream()
                .filter(w -> w.status() == WordStatus.LEARNING && "HIGH".equals(w.priority()))
                .sorted(byLatestAsc).toList());
        ordered.addAll(words.stream()
                .filter(w -> w.status() == WordStatus.NEW)
                .sorted(Comparator.comparing((WordProgress w) -> w.exercise().getDifficulty())
                        .thenComparing(w -> w.exercise().getId()))
                .toList());
        ordered.addAll(words.stream()
                .filter(w -> w.status() == WordStatus.LEARNING && !"HIGH".equals(w.priority()))
                .sorted(byLatestAsc).toList());
        ordered.addAll(words.stream()
                .filter(w -> w.status() == WordStatus.MASTERED)
                .sorted(Comparator.comparing(WordProgress::lastAttemptedAt,
                        Comparator.nullsFirst(Comparator.naturalOrder())))
                .toList());

        return ordered.stream().limit(Math.max(1, count)).map(WordProgress::exercise)
                .collect(Collectors.toList());
    }
}
