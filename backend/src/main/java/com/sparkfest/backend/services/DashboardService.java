package com.sparkfest.backend.services;

import com.sparkfest.backend.dtos.dashboard.DashboardResponse;
import com.sparkfest.backend.dtos.dashboard.DashboardResponse.CategoryProgress;
import com.sparkfest.backend.dtos.dashboard.DashboardResponse.DayActivity;
import com.sparkfest.backend.dtos.dashboard.DashboardResponse.TierResponse;
import com.sparkfest.backend.dtos.dashboard.DashboardResponse.TrendPoint;
import com.sparkfest.backend.dtos.session.SessionSummaryResponse;
import com.sparkfest.backend.mappers.DtoMapper;
import com.sparkfest.backend.models.*;
import com.sparkfest.backend.repositories.AttemptRepository;
import com.sparkfest.backend.repositories.SessionExerciseRepository;
import com.sparkfest.backend.repositories.SessionRepository;
import com.sparkfest.backend.support.Scoring;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

/** Everything the Home and Progress screens show, in one call. */
@Service
@RequiredArgsConstructor
public class DashboardService {

    private static final int RECENT_SESSIONS = 5;
    private static final int TREND_POINTS = 10;

    private final AttemptRepository attemptRepository;
    private final SessionRepository sessionRepository;
    private final SessionExerciseRepository sessionExerciseRepository;
    private final ChildService childService;
    private final ProgressService progressService;
    private final RewardService rewardService;
    private final DtoMapper mapper;

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(Long childId) {
        Child child = childService.requireActive(childId);
        Language lang = child.effectiveLanguage();
        LocalDate today = LocalDate.now();

        // ── Attempts (all languages) ──
        List<Attempt> attempts = attemptRepository.findAllByChildId(childId);
        long total = attempts.size();
        long passed = attempts.stream().filter(a -> Boolean.TRUE.equals(a.getPassed())).count();
        List<BigDecimal> scores = attempts.stream().map(Attempt::getAccuracyScore)
                .filter(Objects::nonNull).toList();
        BigDecimal accuracy = scores.isEmpty() ? null : scores.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(scores.size()), 2, RoundingMode.HALF_UP);
        BigDecimal passRate = total == 0 ? null
                : BigDecimal.valueOf(100.0 * passed / total).setScale(2, RoundingMode.HALF_UP);

        // ── Streaks ──
        Set<LocalDate> days = attempts.stream().map(a -> a.getRecordedAt().toLocalDate())
                .collect(Collectors.toSet());

        // ── Words (current language) ──
        List<ProgressService.WordProgress> words = progressService.wordProgress(childId, lang, null);
        int mastered = (int) words.stream().filter(w -> w.status() == ProgressService.WordStatus.MASTERED).count();
        int practiced = (int) words.stream().filter(w -> w.status() != ProgressService.WordStatus.NEW).count();
        Scoring.TierProgress tier = Scoring.tierFor(mastered);

        return DashboardResponse.builder()
                .child(mapper.toChild(child))
                .totalSessions(sessionRepository.countByChildId(childId)
                        - sessionRepository.countByChildIdAndStatus(childId, Session.SessionStatus.CANCELLED))
                .completedSessions(sessionRepository.countByChildIdAndStatus(childId, Session.SessionStatus.COMPLETED))
                .totalAttempts(total)
                .passedAttempts(passed)
                .overallAccuracy(accuracy)
                .passRate(passRate)
                .totalStars(rewardService.totalStars(childId))
                .today(rewardService.today(childId))
                .currentStreak(Scoring.currentStreak(days, today))
                .bestStreak(Scoring.bestStreak(days))
                .practicedToday(days.contains(today))
                .tier(new TierResponse(tier.current().level(), tier.current().name(),
                        tier.next() == null ? null : tier.next().name(),
                        tier.next() == null ? null : tier.next().unlockAt(),
                        mastered, tier.progressPct()))
                .wordsPracticed(practiced)
                .wordsMastered(mastered)
                .totalWords(words.size())
                .weeklyActivity(weekly(attempts, today))
                .accuracyTrend(trend(childId))
                .categories(categories(words))
                .recentSessions(recentSessions(childId))
                .build();
    }

    private static List<DayActivity> weekly(List<Attempt> attempts, LocalDate today) {
        Map<LocalDate, List<Attempt>> byDay = attempts.stream()
                .collect(Collectors.groupingBy(a -> a.getRecordedAt().toLocalDate()));
        List<DayActivity> week = new ArrayList<>(7);
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            List<Attempt> list = byDay.getOrDefault(d, List.of());
            week.add(new DayActivity(d, d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    list.size(), list.stream().filter(a -> Boolean.TRUE.equals(a.getPassed())).count()));
        }
        return week;
    }

    private List<TrendPoint> trend(Long childId) {
        List<Session> completed = sessionRepository.findRecentByChildId(childId,
                Session.SessionStatus.CANCELLED, PageRequest.of(0, 50)).stream()
                .filter(s -> s.getStatus() == Session.SessionStatus.COMPLETED && s.getTotalScore() != null)
                .limit(TREND_POINTS)
                .toList();
        List<TrendPoint> points = new ArrayList<>(completed.stream()
                .map(s -> new TrendPoint(s.getId(),
                        (s.getCompletedAt() != null ? s.getCompletedAt() : s.getStartedAt()).toLocalDate(),
                        s.getTotalScore(), s.getStars() == null ? 0 : s.getStars()))
                .toList());
        Collections.reverse(points); // oldest → newest for charts
        return points;
    }

    private static List<CategoryProgress> categories(List<ProgressService.WordProgress> words) {
        Map<String, List<ProgressService.WordProgress>> byCat = words.stream()
                .filter(w -> w.exercise().getCategory() != null)
                .collect(Collectors.groupingBy(w -> w.exercise().getCategory(), TreeMap::new, Collectors.toList()));
        return byCat.entrySet().stream()
                .map(e -> new CategoryProgress(e.getKey(), e.getValue().size(),
                        (int) e.getValue().stream().filter(w -> w.status() != ProgressService.WordStatus.NEW).count(),
                        (int) e.getValue().stream().filter(w -> w.status() == ProgressService.WordStatus.MASTERED).count()))
                .toList();
    }

    private List<SessionSummaryResponse> recentSessions(Long childId) {
        List<Session> recent = sessionRepository.findRecentByChildId(childId,
                Session.SessionStatus.CANCELLED, PageRequest.of(0, RECENT_SESSIONS));
        if (recent.isEmpty()) {
            return List.of();
        }
        List<Long> ids = recent.stream().map(Session::getId).toList();

        Map<Long, List<Exercise>> exercisesBySession = new HashMap<>();
        for (SessionExercise se : sessionExerciseRepository.findBySessionIds(ids)) {
            exercisesBySession.computeIfAbsent(se.getSession().getId(), k -> new ArrayList<>()).add(se.getExercise());
        }
        Map<Long, Long> attemptCounts = attemptRepository.countBySessionIds(ids).stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));

        return recent.stream()
                .map(s -> mapper.toSessionSummary(s, exercisesBySession.getOrDefault(s.getId(), List.of()),
                        attemptCounts.getOrDefault(s.getId(), 0L)))
                .toList();
    }
}
