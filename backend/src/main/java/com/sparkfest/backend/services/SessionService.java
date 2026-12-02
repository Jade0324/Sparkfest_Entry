package com.sparkfest.backend.services;

import com.sparkfest.backend.dtos.session.SessionDetailResponse;
import com.sparkfest.backend.dtos.session.SessionSummaryResponse;
import com.sparkfest.backend.dtos.session.StartSessionRequest;
import com.sparkfest.backend.exceptions.ResourceNotFoundException;
import com.sparkfest.backend.mappers.DtoMapper;
import com.sparkfest.backend.models.*;
import com.sparkfest.backend.repositories.AttemptRepository;
import com.sparkfest.backend.repositories.ExerciseRepository;
import com.sparkfest.backend.repositories.SessionRepository;
import com.sparkfest.backend.support.Scoring;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SessionService {

    static final int DEFAULT_SMART_COUNT = 3;

    private final SessionRepository sessionRepository;
    private final ExerciseRepository exerciseRepository;
    private final AttemptRepository attemptRepository;
    private final ChildService childService;
    private final ProgressService progressService;
    private final DtoMapper mapper;

    @Transactional
    public SessionDetailResponse startSession(StartSessionRequest request) {
        Child child = childService.requireActive(request.childId());
        Language language = request.language() != null ? request.language() : child.effectiveLanguage();

        List<Long> ids = request.exerciseIds() == null ? List.of()
                : request.exerciseIds().stream().filter(Objects::nonNull).distinct().toList();

        List<Exercise> exercises;
        Session.SessionMode mode;
        if (ids.isEmpty()) {
            mode = Session.SessionMode.SMART;
            int count = request.count() == null ? DEFAULT_SMART_COUNT : request.count();
            exercises = progressService.recommend(child.getId(), language, count, null);
            if (exercises.isEmpty()) {
                throw new IllegalStateException("There are no exercises to practise yet");
            }
        } else {
            mode = Session.SessionMode.MANUAL;
            Map<Long, Exercise> byId = exerciseRepository.findAllById(ids).stream()
                    .collect(Collectors.toMap(Exercise::getId, Function.identity()));
            List<Long> missing = ids.stream().filter(id -> !byId.containsKey(id)).toList();
            if (!missing.isEmpty()) {
                throw new ResourceNotFoundException("Exercise(s) not found: " + missing);
            }
            exercises = ids.stream().map(byId::get).toList();
        }

        // One open session per child: leaving a session half-way abandons it.
        sessionRepository.findByChildIdAndStatusIn(child.getId(),
                List.of(Session.SessionStatus.IN_PROGRESS, Session.SessionStatus.PENDING))
                .forEach(Session::cancel);

        Session session = Session.builder()
                .childId(child.getId())
                .language(language)
                .mode(mode)
                .build();
        session.start();
        for (short i = 0; i < exercises.size(); i++) {
            session.getSessionExercises().add(SessionExercise.builder()
                    .session(session)
                    .exercise(exercises.get(i))
                    .sequenceOrder(i)
                    .build());
        }
        return mapper.toSessionDetail(sessionRepository.save(session));
    }

    @Transactional(readOnly = true)
    public SessionDetailResponse getSession(Long sessionId) {
        return mapper.toSessionDetail(require(sessionId));
    }

    @Transactional
    public SessionSummaryResponse completeSession(Long sessionId) {
        Session session = require(sessionId);
        if (session.getStatus() == Session.SessionStatus.COMPLETED) {
            throw new IllegalStateException("Session is already completed");
        }
        if (session.getStatus() == Session.SessionStatus.CANCELLED) {
            throw new IllegalStateException("Session was cancelled");
        }

        List<Attempt> attempts = session.getAttempts();
        BigDecimal mean = meanScore(attempts);
        short stars = Scoring.stars(mean, attempts.size());
        session.complete(mean, stars);

        List<Exercise> exercises = session.getSessionExercises().stream()
                .map(SessionExercise::getExercise).toList();
        Language lang = session.effectiveLanguage();

        Set<Long> exerciseIds = exercises.stream().map(Exercise::getId).collect(Collectors.toSet());
        Set<Long> masteredBefore = masteredIds(session.getChildId(), lang, session.getId(), exerciseIds);
        Set<Long> masteredNow = masteredIds(session.getChildId(), lang, null, exerciseIds);
        List<String> newlyMastered = exercises.stream()
                .filter(e -> masteredNow.contains(e.getId()) && !masteredBefore.contains(e.getId()))
                .map(e -> e.displayWord(lang))
                .toList();

        Set<LocalDate> days = attemptRepository.findAllByChildId(session.getChildId()).stream()
                .map(a -> a.getRecordedAt().toLocalDate()).collect(Collectors.toSet());

        return mapper.toSessionSummaryBuilder(session, exercises, attempts.size())
                .newlyMastered(newlyMastered)
                .currentStreak(Scoring.currentStreak(days, LocalDate.now()))
                .build();
    }

    /** The child left mid-way. Completed sessions cannot be cancelled. */
    @Transactional
    public SessionDetailResponse cancelSession(Long sessionId) {
        Session session = require(sessionId);
        if (session.getStatus() == Session.SessionStatus.COMPLETED) {
            throw new IllegalStateException("Session is already completed");
        }
        if (session.isOpen()) {
            session.cancel();
        }
        return mapper.toSessionDetail(session);
    }

    // ── Helpers ────────────────────────────────────────────

    Session require(Long sessionId) {
        return sessionRepository.findById(sessionId)
                .orElseThrow(() -> ResourceNotFoundException.of("Session", sessionId));
    }

    static BigDecimal meanScore(List<Attempt> attempts) {
        List<BigDecimal> scores = attempts.stream().map(Attempt::getAccuracyScore)
                .filter(Objects::nonNull).toList();
        if (scores.isEmpty()) {
            return BigDecimal.ZERO.setScale(2);
        }
        return scores.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(scores.size()), 2, RoundingMode.HALF_UP);
    }

    private Set<Long> masteredIds(Long childId, Language lang, Long excludeSessionId, Set<Long> among) {
        return progressService.wordProgress(childId, lang, excludeSessionId).stream()
                .filter(w -> among.contains(w.exercise().getId()))
                .filter(w -> w.status() == ProgressService.WordStatus.MASTERED)
                .map(w -> w.exercise().getId())
                .collect(Collectors.toSet());
    }
}
