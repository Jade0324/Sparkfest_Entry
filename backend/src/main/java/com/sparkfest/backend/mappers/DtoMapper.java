package com.sparkfest.backend.mappers;

import com.sparkfest.backend.dtos.attempt.AttemptResponse;
import com.sparkfest.backend.dtos.child.ChildResponse;
import com.sparkfest.backend.dtos.exercise.ExerciseResponse;
import com.sparkfest.backend.dtos.exercise.LevelResponse;
import com.sparkfest.backend.dtos.exercise.SessionExerciseResponse;
import com.sparkfest.backend.dtos.session.SessionDetailResponse;
import com.sparkfest.backend.dtos.session.SessionSummaryResponse;
import com.sparkfest.backend.models.*;
import org.springframework.stereotype.Component;

import java.util.List;

/** The one place entities become API responses. Call inside a transaction (lazy relations). */
@Component
public class DtoMapper {

    public ChildResponse toChild(Child c) {
        return ChildResponse.builder()
                .id(c.getId())
                .name(c.getFullName())
                .age(c.getAge())
                .avatar(c.getAvatar())
                .language(c.effectiveLanguage())
                .speechLocale(c.effectiveLanguage().speechLocale())
                .speechRate(c.effectiveSpeechRate())
                .dailyGoalWords(c.effectiveDailyGoal())
                .dailyLimitMinutes(c.effectiveDailyLimit())
                .voiceDiary(Boolean.TRUE.equals(c.getVoiceDiary()))
                .aiConsent(c.getAiConsent())
                .theme(c.getTheme() == null ? "meadow" : c.getTheme())
                .createdAt(c.getCreatedAt())
                .build();
    }

    public ExerciseResponse toExercise(Exercise e, Language language) {
        Language lang = Language.orDefault(language);
        List<LevelResponse> levels = e.levels(lang).stream()
                .map(l -> new LevelResponse(l.level(), l.label(), l.prompt(), l.text(), l.imageUrl()))
                .toList();
        return ExerciseResponse.builder()
                .id(e.getId())
                .targetWord(e.getTargetWord())
                .nativeWord(e.getNativeWord())
                .word(e.displayWord(lang))
                .syllables(e.syllablesFor(lang))
                .language(lang)
                .category(e.getCategory())
                .emoji(e.getEmoji())
                .difficulty(e.getDifficulty())
                .phonemeFocus(e.getPhonemeFocus())
                .instructions(e.getInstructions())
                .active(Boolean.TRUE.equals(e.getIsActive()))
                .levels(levels)
                .build();
    }

    public AttemptResponse toAttempt(Attempt a) {
        return AttemptResponse.builder()
                .id(a.getId())
                .sessionId(a.getSession().getId())
                .exerciseId(a.getExercise().getId())
                .targetWord(a.getExercise().getTargetWord())
                .level(a.effectiveLevel())
                .language(a.effectiveLanguage())
                .targetText(a.getTargetText())
                .attemptNumber(a.getAttemptNumber())
                .transcript(a.getTranscript())
                .transcriptScore(a.getTranscriptScore())
                .aiScore(a.getAiScore())
                .accuracyScore(a.getAccuracyScore())
                .passed(a.getPassed())
                .evaluated(a.getAiScore() != null)
                .heardText(a.getHeardText())
                .aiFeedback(a.getAiFeedback())
                .aiTip(a.getAiTip())
                .recordedAt(a.getRecordedAt())
                .evaluatedAt(a.getEvaluatedAt())
                .build();
    }

    public SessionDetailResponse toSessionDetail(Session s) {
        Language lang = s.effectiveLanguage();
        return SessionDetailResponse.builder()
                .id(s.getId())
                .childId(s.getChildId())
                .status(s.getStatus().name())
                .mode(s.getMode() == null ? Session.SessionMode.MANUAL.name() : s.getMode().name())
                .language(lang)
                .speechLocale(lang.speechLocale())
                .stars(s.getStars())
                .totalScore(s.getTotalScore())
                .createdAt(s.getCreatedAt())
                .startedAt(s.getStartedAt())
                .completedAt(s.getCompletedAt())
                .exercises(s.getSessionExercises().stream()
                        .map(se -> new SessionExerciseResponse(se.getSequenceOrder(),
                                toExercise(se.getExercise(), lang)))
                        .toList())
                .attempts(s.getAttempts().stream().map(this::toAttempt).toList())
                .build();
    }

    /** Summary card for lists (Home, Progress). */
    public SessionSummaryResponse toSessionSummary(Session s, List<Exercise> exercises, long attemptCount) {
        return toSessionSummaryBuilder(s, exercises, attemptCount).build();
    }

    public SessionSummaryResponse.SessionSummaryResponseBuilder toSessionSummaryBuilder(
            Session s, List<Exercise> exercises, long attemptCount) {
        Language lang = s.effectiveLanguage();
        return SessionSummaryResponse.builder()
                .id(s.getId())
                .status(s.getStatus().name())
                .mode(s.getMode() == null ? Session.SessionMode.MANUAL.name() : s.getMode().name())
                .title(sessionTitle(s, exercises, lang))
                .emoji(exercises.isEmpty() ? null : exercises.get(0).getEmoji())
                .totalScore(s.getTotalScore())
                .stars(s.getStars() == null ? 0 : s.getStars())
                .startedAt(s.getStartedAt())
                .completedAt(s.getCompletedAt())
                .exerciseCount(exercises.size())
                .attemptCount(attemptCount)
                .newlyMastered(List.of());
    }

    static String sessionTitle(Session s, List<Exercise> exercises, Language lang) {
        if (s.getMode() == Session.SessionMode.SMART) {
            return lang == Language.TL ? "Pagsasanay ni LORO" : "Practice for me";
        }
        List<String> words = exercises.stream().map(e -> e.displayWord(lang)).toList();
        return switch (words.size()) {
            case 0 -> "Practice";
            case 1 -> words.get(0);
            case 2 -> words.get(0) + " & " + words.get(1);
            default -> words.get(0) + ", " + words.get(1) + " +" + (words.size() - 2);
        };
    }
}
