package com.sparkfest.backend.services;

import com.sparkfest.backend.dtos.report.ReportResponse;
import com.sparkfest.backend.dtos.report.ReportResponse.Day;
import com.sparkfest.backend.dtos.report.ReportResponse.Sound;
import com.sparkfest.backend.dtos.report.ReportResponse.WordScore;
import com.sparkfest.backend.mappers.DtoMapper;
import com.sparkfest.backend.models.Attempt;
import com.sparkfest.backend.models.Child;
import com.sparkfest.backend.models.Language;
import com.sparkfest.backend.repositories.AttemptRepository;
import com.sparkfest.backend.services.ProgressService.WordProgress;
import com.sparkfest.backend.services.ProgressService.WordStatus;
import com.sparkfest.backend.support.Scoring;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

/** What a parent wants to know about the last week, in one call. */
@Service
@RequiredArgsConstructor
public class ReportService {

    private final ChildService childService;
    private final ProgressService progressService;
    private final RewardService rewardService;
    private final AttemptRepository attemptRepository;
    private final DtoMapper mapper;

    @Transactional(readOnly = true)
    public ReportResponse weekly(Long childId, int days) {
        Child child = childService.requireActive(childId);
        Language lang = child.effectiveLanguage();
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusDays(days - 1L);
        LocalDate prevFrom = from.minusDays(days);

        List<Attempt> all = attemptRepository.findAllByChildId(childId);
        List<Attempt> period = between(all, from, to);
        List<Attempt> previous = between(all, prevFrom, from.minusDays(1));

        Map<LocalDate, List<Attempt>> byDay = period.stream()
                .collect(Collectors.groupingBy(a -> a.getRecordedAt().toLocalDate()));
        List<Day> dayList = new ArrayList<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            List<Attempt> list = byDay.getOrDefault(d, List.of());
            dayList.add(new Day(d, d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    list.isEmpty() ? 0 : RewardService.minutes(list), list.size(),
                    (int) list.stream().map(a -> a.getExercise().getId()).distinct().count()));
        }

        List<WordProgress> words = progressService.wordProgress(childId, lang, null);
        int mastered = (int) words.stream().filter(w -> w.status() == WordStatus.MASTERED).count();
        Set<LocalDate> activeDays = all.stream().map(a -> a.getRecordedAt().toLocalDate()).collect(Collectors.toSet());

        return ReportResponse.builder()
                .child(mapper.toChild(child))
                .from(from)
                .to(to)
                .minutes(dayList.stream().mapToInt(Day::minutes).sum())
                .sessions((int) period.stream().map(a -> a.getSession().getId()).distinct().count())
                .attempts(period.size())
                .wordsPracticed((int) period.stream().map(a -> a.getExercise().getId()).distinct().count())
                .avgScore(average(period))
                .prevAvgScore(average(previous))
                .daysPracticed((int) dayList.stream().filter(d -> d.attempts() > 0).count())
                .currentStreak(Scoring.currentStreak(activeDays, to))
                .totalStars(rewardService.totalStars(childId))
                .tier(Scoring.tierFor(mastered).current().name())
                .wordsMastered(mastered)
                .totalWords(words.size())
                .days(dayList)
                .newlyMastered(words.stream()
                        .filter(w -> masteredOn(w).map(d -> !d.isBefore(from) && !d.isAfter(to)).orElse(false))
                        .map(w -> w.exercise().displayWord(lang)).toList())
                .sounds(sounds(words, lang))
                .strongest(words.stream()
                        .filter(w -> w.latestScore() != null && w.latestScore().compareTo(BigDecimal.valueOf(80)) >= 0)
                        .sorted(Comparator.comparing(WordProgress::latestScore).reversed())
                        .limit(3).map(w -> wordScore(w, lang)).toList())
                .needsWork(words.stream()
                        .filter(w -> w.status() == WordStatus.LEARNING && w.latestScore() != null
                                && w.latestScore().compareTo(BigDecimal.valueOf(80)) < 0)
                        .sorted(Comparator.comparing(WordProgress::latestScore))
                        .limit(3).map(w -> wordScore(w, lang)).toList())
                .build();
    }

    /** The day the last of the three levels was first passed. */
    static Optional<LocalDate> masteredOn(WordProgress w) {
        if (w.status() != WordStatus.MASTERED) {
            return Optional.empty();
        }
        LocalDate latest = null;
        for (int level = 1; level <= 3; level++) {
            final int lv = level;
            Optional<LocalDate> first = w.attempts().stream()
                    .filter(a -> Boolean.TRUE.equals(a.getPassed()) && a.effectiveLevel() == lv)
                    .map(a -> a.getRecordedAt().toLocalDate()).min(Comparator.naturalOrder());
            if (first.isEmpty()) {
                return Optional.empty();
            }
            latest = latest == null || first.get().isAfter(latest) ? first.get() : latest;
        }
        return Optional.ofNullable(latest);
    }

    private static List<Sound> sounds(List<WordProgress> words, Language lang) {
        Map<String, List<WordProgress>> byPhoneme = words.stream()
                .filter(w -> w.exercise().getPhonemeFocus() != null)
                .collect(Collectors.groupingBy(w -> w.exercise().getPhonemeFocus(), TreeMap::new, Collectors.toList()));
        List<Sound> sounds = new ArrayList<>();
        byPhoneme.forEach((phoneme, list) -> {
            List<BigDecimal> scores = list.stream().map(WordProgress::latestScore).filter(Objects::nonNull).toList();
            BigDecimal avg = scores.isEmpty() ? null : scores.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                    .divide(BigDecimal.valueOf(scores.size()), 0, RoundingMode.HALF_UP);
            String status = avg == null ? "NEW" : avg.intValue() >= 80 ? "STRONG" : avg.intValue() >= 60 ? "WORKING" : "PRACTICE";
            sounds.add(new Sound(phoneme, status, avg, list.stream().map(w -> w.exercise().displayWord(lang)).toList()));
        });
        // Sounds needing practice first, then working, strong, new
        List<String> order = List.of("PRACTICE", "WORKING", "STRONG", "NEW");
        sounds.sort(Comparator.comparingInt(s -> order.indexOf(s.status())));
        return sounds;
    }

    private static WordScore wordScore(WordProgress w, Language lang) {
        return new WordScore(w.exercise().getId(), w.exercise().displayWord(lang), w.exercise().getEmoji(),
                w.latestScore(), w.status().name());
    }

    private static List<Attempt> between(List<Attempt> all, LocalDate from, LocalDate to) {
        return all.stream().filter(a -> {
            LocalDate d = a.getRecordedAt().toLocalDate();
            return !d.isBefore(from) && !d.isAfter(to);
        }).toList();
    }

    private static BigDecimal average(List<Attempt> attempts) {
        List<BigDecimal> scores = attempts.stream().map(Attempt::getAccuracyScore).filter(Objects::nonNull).toList();
        return scores.isEmpty() ? null : scores.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(scores.size()), 0, RoundingMode.HALF_UP);
    }
}
