package com.sparkfest.backend.services;

import com.sparkfest.backend.dtos.rewards.QuestResponse;
import com.sparkfest.backend.dtos.rewards.RewardResponse;
import com.sparkfest.backend.dtos.rewards.TodayResponse;
import com.sparkfest.backend.models.*;
import com.sparkfest.backend.repositories.AttemptRepository;
import com.sparkfest.backend.repositories.RewardEventRepository;
import com.sparkfest.backend.repositories.SessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/** Daily quests, the daily goal/limit, story rewards and the star total. */
@Service
@RequiredArgsConstructor
public class RewardService {

    public static final int QUEST_STARS = 3;
    public static final int STORY_STARS = 2;

    /** Quest kinds and their targets, rotated by date. */
    enum QuestKind {
        WORDS(4), PERFECT(3), NEW_WORD(1), SENTENCES(2), STORY(1);

        final int target;

        QuestKind(int target) {
            this.target = target;
        }
    }

    private final AttemptRepository attemptRepository;
    private final SessionRepository sessionRepository;
    private final RewardEventRepository rewardRepository;
    private final ChildService childService;

    /** Session stars + quest and story stars. */
    @Transactional(readOnly = true)
    public long totalStars(Long childId) {
        return sessionRepository.sumStarsByChildId(childId, Session.SessionStatus.COMPLETED)
                + rewardRepository.sumStarsByChildId(childId);
    }

    @Transactional(readOnly = true)
    public TodayResponse today(Long childId) {
        Child child = childService.requireActive(childId);
        LocalDate today = LocalDate.now();
        List<Attempt> all = attemptRepository.findAllByChildId(childId);
        List<Attempt> todays = all.stream().filter(a -> a.getRecordedAt().toLocalDate().equals(today)).toList();

        int words = (int) todays.stream().map(a -> a.getExercise().getId()).distinct().count();
        int minutes = minutes(todays);
        int limit = child.effectiveDailyLimit();
        return new TodayResponse(words, child.effectiveDailyGoal(), words >= child.effectiveDailyGoal(),
                minutes, limit, limit > 0 && minutes >= limit, quest(childId, today, all, todays));
    }

    @Transactional
    public RewardResponse claimQuest(Long childId) {
        childService.requireActive(childId);
        LocalDate today = LocalDate.now();
        List<Attempt> all = attemptRepository.findAllByChildId(childId);
        List<Attempt> todays = all.stream().filter(a -> a.getRecordedAt().toLocalDate().equals(today)).toList();
        QuestResponse quest = quest(childId, today, all, todays);
        if (!quest.complete()) {
            throw new IllegalStateException("Today's quest isn't finished yet");
        }
        if (quest.claimed()) {
            return new RewardResponse(0, false, totalStars(childId));
        }
        rewardRepository.save(RewardEvent.builder().childId(childId).type(RewardEvent.Type.QUEST)
                .refKey(today.toString()).stars((short) QUEST_STARS).build());
        return new RewardResponse(QUEST_STARS, true, totalStars(childId));
    }

    /** First time a story is finished in a language earns stars; repeats still count for quests. */
    @Transactional
    public RewardResponse completeStory(Long childId, String storyId, Language lang) {
        childService.requireActive(childId);
        String prefix = storyId + "|" + Language.orDefault(lang) + "|";
        String key = prefix + LocalDate.now();
        boolean first = !rewardRepository.existsByChildIdAndTypeAndRefKeyStartingWith(childId,
                RewardEvent.Type.STORY, prefix);
        if (!rewardRepository.existsByChildIdAndTypeAndRefKey(childId, RewardEvent.Type.STORY, key)) {
            rewardRepository.save(RewardEvent.builder().childId(childId).type(RewardEvent.Type.STORY)
                    .refKey(key).stars((short) (first ? STORY_STARS : 0)).build());
        }
        return new RewardResponse(first ? STORY_STARS : 0, first, totalStars(childId));
    }

    /** Story ids (any language) this child has finished. */
    @Transactional(readOnly = true)
    public Set<String> completedStories(Long childId) {
        return rewardRepository.findByChildIdAndTypeOrderByCreatedAtDesc(childId, RewardEvent.Type.STORY).stream()
                .map(r -> r.getRefKey().split("\\|")[0])
                .collect(Collectors.toSet());
    }

    // ── internals ─────────────────────────────────────────────

    static QuestKind kindFor(Long childId, LocalDate date) {
        QuestKind[] kinds = QuestKind.values();
        return kinds[(int) Math.floorMod(date.toEpochDay() + childId, kinds.length)];
    }

    private QuestResponse quest(Long childId, LocalDate today, List<Attempt> all, List<Attempt> todays) {
        QuestKind kind = kindFor(childId, today);
        int progress = switch (kind) {
            case WORDS -> (int) todays.stream().map(a -> a.getExercise().getId()).distinct().count();
            case PERFECT -> (int) todays.stream()
                    .filter(a -> a.getAccuracyScore() != null && a.getAccuracyScore().compareTo(BigDecimal.valueOf(90)) >= 0)
                    .count();
            case NEW_WORD -> {
                Map<Long, LocalDate> firstSeen = new HashMap<>();
                for (Attempt a : all) {
                    firstSeen.putIfAbsent(a.getExercise().getId(), a.getRecordedAt().toLocalDate());
                }
                yield (int) firstSeen.values().stream().filter(today::equals).count();
            }
            case SENTENCES -> (int) todays.stream()
                    .filter(a -> Boolean.TRUE.equals(a.getPassed()) && a.effectiveLevel() == 3)
                    .count();
            case STORY -> (int) rewardRepository.findByChildIdAndCreatedAtAfter(childId, today.atStartOfDay()).stream()
                    .filter(r -> r.getType() == RewardEvent.Type.STORY)
                    .count();
        };
        boolean claimed = rewardRepository.existsByChildIdAndTypeAndRefKey(childId, RewardEvent.Type.QUEST,
                today.toString());
        return new QuestResponse(today, kind.name(), kind.target, Math.min(progress, kind.target),
                progress >= kind.target, claimed, QUEST_STARS);
    }

    /** Minutes per session from first to last attempt, at least one minute each. */
    static int minutes(List<Attempt> attempts) {
        Map<Long, List<LocalDateTime>> bySession = attempts.stream().collect(Collectors.groupingBy(
                a -> a.getSession().getId(), Collectors.mapping(Attempt::getRecordedAt, Collectors.toList())));
        long total = 0;
        for (List<LocalDateTime> times : bySession.values()) {
            LocalDateTime first = Collections.min(times);
            LocalDateTime last = Collections.max(times);
            total += Math.max(1, Duration.between(first, last).toMinutes() + 1);
        }
        return (int) total;
    }

    /** Exposed for the report: practice minutes per day. */
    static Map<LocalDate, Integer> minutesByDay(List<Attempt> attempts) {
        return attempts.stream().collect(Collectors.groupingBy(a -> a.getRecordedAt().toLocalDate()))
                .entrySet().stream()
                .collect(Collectors.toMap(Map.Entry::getKey, e -> minutes(e.getValue())));
    }
}
