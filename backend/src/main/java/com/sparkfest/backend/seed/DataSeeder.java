package com.sparkfest.backend.seed;

import com.sparkfest.backend.models.*;
import com.sparkfest.backend.repositories.AttemptRepository;
import com.sparkfest.backend.repositories.ChildRepository;
import com.sparkfest.backend.repositories.ExerciseRepository;
import com.sparkfest.backend.repositories.SessionRepository;
import com.sparkfest.backend.support.Scoring;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Consumer;
import java.util.function.Supplier;

/**
 * Idempotent startup seeding, safe on every boot and on any database:
 * <ul>
 *   <li>upserts the exercise library from {@code seed/exercises.json} — only
 *       fills empty fields, never overwrites edits;</li>
 *   <li>adds missing Tagalog translations;</li>
 *   <li>backfills level/language on attempts recorded before levels existed;</li>
 *   <li>creates a profile for legacy history recorded under child #1;</li>
 *   <li>cancels sessions abandoned for more than 6 hours.</li>
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "loro.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DataSeeder implements ApplicationRunner {

    private final ExerciseRepository exerciseRepository;
    private final AttemptRepository attemptRepository;
    private final ChildRepository childRepository;
    private final SessionRepository sessionRepository;
    private final JsonMapper json;

    record SeedExercise(String targetWord, String nativeWord, String category, Short difficulty,
            String emoji, String phonemeFocus, List<String> images, List<String> syllables,
            List<List<String>> en, List<List<String>> tl) {
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {
        int created = 0;
        int updated = 0;
        for (SeedExercise seed : loadSeeds()) {
            Exercise existing = exerciseRepository.findFirstByTargetWordIgnoreCase(seed.targetWord()).orElse(null);
            if (existing == null) {
                exerciseRepository.save(newExercise(seed));
                created++;
            } else if (fillMissing(existing, seed)) {
                updated++;
            }
        }
        int backfilled = backfillAttemptLevels();
        int starred = backfillStars();
        boolean legacyChild = ensureLegacyChild();
        int stale = sessionRepository.cancelStale(Session.SessionStatus.IN_PROGRESS,
                Session.SessionStatus.CANCELLED, LocalDateTime.now().minusHours(6));

        log.info("[Seed] exercises created={} updated={} · attempts backfilled={} · sessions starred={} · "
                + "legacy child created={} · stale sessions cancelled={}",
                created, updated, backfilled, starred, legacyChild, stale);
    }

    /** Completed sessions from before stars existed get stars from their saved score. */
    private int backfillStars() {
        int n = 0;
        for (Session s : sessionRepository.findAll()) {
            if (s.getStatus() == Session.SessionStatus.COMPLETED && s.getStars() == null) {
                s.setStars(Scoring.stars(s.getTotalScore(), s.getAttempts().size()));
                n++;
            }
        }
        return n;
    }

    private List<SeedExercise> loadSeeds() throws Exception {
        try (InputStream in = new ClassPathResource("seed/exercises.json").getInputStream()) {
            return json.readValue(in, new TypeReference<List<SeedExercise>>() {
            });
        }
    }

    private Exercise newExercise(SeedExercise s) {
        Exercise e = Exercise.builder()
                .targetWord(s.targetWord())
                .difficulty(s.difficulty() == null ? 1 : s.difficulty())
                .build();
        fillMissing(e, s);
        return e;
    }

    /** Fills only empty fields. Returns true if anything changed. */
    private boolean fillMissing(Exercise e, SeedExercise s) {
        boolean[] changed = { false };
        fill(e::getNativeWord, e::setNativeWord, s.nativeWord(), changed);
        fill(e::getCategory, e::setCategory, s.category(), changed);
        fill(e::getEmoji, e::setEmoji, s.emoji(), changed);
        fill(e::getPhonemeFocus, e::setPhonemeFocus, s.phonemeFocus(), changed);
        List<String> syl = s.syllables() == null ? List.of() : s.syllables();
        fill(e::getSyllables, e::setSyllables, at(syl, 0), changed);

        List<String> img = s.images() == null ? List.of() : s.images();
        fill(e::getLevel1ImageUrl, e::setLevel1ImageUrl, at(img, 0), changed);
        fill(e::getLevel2ImageUrl, e::setLevel2ImageUrl, at(img, 1), changed);
        fill(e::getLevel3ImageUrl, e::setLevel3ImageUrl, at(img, 2), changed);

        List<List<String>> en = s.en() == null ? List.of() : s.en();
        fill(e::getLevel1Prompt, e::setLevel1Prompt, pair(en, 0, 0), changed);
        fill(e::getLevel1Text, e::setLevel1Text, pair(en, 0, 1), changed);
        fill(e::getLevel2Prompt, e::setLevel2Prompt, pair(en, 1, 0), changed);
        fill(e::getLevel2Text, e::setLevel2Text, pair(en, 1, 1), changed);
        fill(e::getLevel3Prompt, e::setLevel3Prompt, pair(en, 2, 0), changed);
        fill(e::getLevel3Text, e::setLevel3Text, pair(en, 2, 1), changed);

        if (s.tl() != null && !s.tl().isEmpty() && e.translation(Language.TL).isEmpty()) {
            List<List<String>> tl = s.tl();
            e.getTranslations().add(ExerciseTranslation.builder()
                    .exercise(e)
                    .language(Language.TL)
                    .level1Prompt(pair(tl, 0, 0)).level1Text(pair(tl, 0, 1))
                    .level2Prompt(pair(tl, 1, 0)).level2Text(pair(tl, 1, 1))
                    .level3Prompt(pair(tl, 2, 0)).level3Text(pair(tl, 2, 1))
                    .build());
            changed[0] = true;
        }
        if (at(syl, 1) != null) {
            e.translation(Language.TL).ifPresent(t -> fill(t::getSyllables, t::setSyllables, at(syl, 1), changed));
        }
        return changed[0];
    }

    private static void fill(Supplier<String> getter, Consumer<String> setter, String value, boolean[] changed) {
        String current = getter.get();
        if ((current == null || current.isBlank()) && value != null && !value.isBlank()) {
            setter.accept(value);
            changed[0] = true;
        }
    }

    private static String at(List<String> list, int i) {
        return i < list.size() ? list.get(i) : null;
    }

    private static String pair(List<List<String>> levels, int level, int field) {
        if (level >= levels.size() || levels.get(level) == null || field >= levels.get(level).size()) {
            return null;
        }
        return levels.get(level).get(field);
    }

    /**
     * Attempts recorded before levels existed: pick the English level whose text
     * the transcript is closest to, and record what was being practised.
     */
    private int backfillAttemptLevels() {
        List<Attempt> legacy = attemptRepository.findWithoutLevel();
        for (Attempt a : legacy) {
            Exercise ex = a.getExercise();
            int bestLevel = 1;
            BigDecimal bestScore = BigDecimal.valueOf(-1);
            for (LevelContent level : ex.levels(Language.EN)) {
                BigDecimal score = Scoring.strictSimilarity(a.getTranscript(), level.text());
                if (score.compareTo(bestScore) > 0) {
                    bestScore = score;
                    bestLevel = level.level();
                }
            }
            LevelContent content = ex.levelFor(Language.EN, bestLevel);
            a.setLevel((short) bestLevel);
            a.setLanguage(Language.EN);
            a.setTargetText(content.text());
            if (a.getTranscriptScore() == null && a.getTranscript() != null) {
                a.setTranscriptScore(Scoring.similarity(a.getTranscript(), content.text()));
            }
            if (a.getPassed() == null && a.getAccuracyScore() != null) {
                a.setPassed(Scoring.passed(a.getAccuracyScore()));
            }
        }
        return legacy.size();
    }

    /**
     * The hackathon build recorded everything under a hardcoded child #1 that
     * never existed. Give that history a real profile so it shows up.
     */
    private boolean ensureLegacyChild() {
        if (childRepository.count() > 0 || sessionRepository.countByChildId(1L) == 0) {
            return false;
        }
        Child child = childRepository.save(Child.builder()
                .fullName("Juan")
                .age((short) 7)
                .avatar("parrot")
                .language(Language.EN)
                .speechRate(0.85)
                .build());
        if (!child.getId().equals(1L)) {
            sessionRepository.reassignChild(1L, child.getId());
        }
        return true;
    }
}
