package com.sparkfest.backend.services;

import com.sparkfest.backend.dtos.attempt.AttemptResponse;
import com.sparkfest.backend.dtos.attempt.SubmitAttemptRequest;
import com.sparkfest.backend.exceptions.ResourceNotFoundException;
import com.sparkfest.backend.mappers.DtoMapper;
import com.sparkfest.backend.models.*;
import com.sparkfest.backend.repositories.AttemptRepository;
import com.sparkfest.backend.repositories.ExerciseRepository;
import com.sparkfest.backend.repositories.SessionRepository;
import com.sparkfest.backend.support.Scoring;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

/**
 * Scores and records one spoken try:
 * <ol>
 *   <li>validate the session/exercise/level and resolve the exact target text;</li>
 *   <li>score the browser transcript against it (instant, free);</li>
 *   <li>if audio was sent, ask Gemini for a pronunciation score + feedback
 *       (outside any DB transaction — it takes a few seconds);</li>
 *   <li>final score = AI score when available, else transcript score; pass ≥ 70.</li>
 * </ol>
 * Audio is used only for evaluation and is never stored.
 */
@Slf4j
@Service
public class AttemptService {

    private final AttemptRepository attemptRepository;
    private final SessionRepository sessionRepository;
    private final ExerciseRepository exerciseRepository;
    private final GeminiService geminiService;
    private final VoiceDiaryService voiceDiary;
    private final DtoMapper mapper;
    private final TransactionTemplate readTx;
    private final TransactionTemplate writeTx;

    public AttemptService(AttemptRepository attemptRepository, SessionRepository sessionRepository,
            ExerciseRepository exerciseRepository, GeminiService geminiService, VoiceDiaryService voiceDiary,
            DtoMapper mapper,
            PlatformTransactionManager txManager) {
        this.attemptRepository = attemptRepository;
        this.sessionRepository = sessionRepository;
        this.exerciseRepository = exerciseRepository;
        this.geminiService = geminiService;
        this.voiceDiary = voiceDiary;
        this.mapper = mapper;
        this.readTx = new TransactionTemplate(txManager);
        this.readTx.setReadOnly(true);
        this.writeTx = new TransactionTemplate(txManager);
    }

    @Transactional(readOnly = true)
    public List<AttemptResponse> getAttemptsBySession(Long sessionId) {
        if (!sessionRepository.existsById(sessionId)) {
            throw ResourceNotFoundException.of("Session", sessionId);
        }
        return attemptRepository.findBySessionIdOrdered(sessionId).stream().map(mapper::toAttempt).toList();
    }

    private record Target(Long childId, Language language, LevelContent content) {
    }

    public AttemptResponse submitAttempt(Long sessionId, SubmitAttemptRequest request) {
        int level = request.levelOrDefault();

        // 1. Validate and resolve what the child had to say.
        Target target = readTx.execute(status -> {
            Session session = sessionRepository.findById(sessionId)
                    .orElseThrow(() -> ResourceNotFoundException.of("Session", sessionId));
            if (!session.isOpen()) {
                throw new IllegalStateException("Session " + sessionId + " is " + session.getStatus());
            }
            Exercise exercise = session.getSessionExercises().stream()
                    .map(SessionExercise::getExercise)
                    .filter(e -> e.getId().equals(request.exerciseId()))
                    .findFirst()
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Exercise " + request.exerciseId() + " is not part of session " + sessionId));
            Language lang = session.effectiveLanguage();
            return new Target(session.getChildId(), lang, exercise.levelFor(lang, level));
        });

        // 2. Transcript score (free, instant).
        String transcript = request.transcript() == null ? null : request.transcript().trim();
        BigDecimal transcriptScore = transcript == null || transcript.isEmpty()
                ? null
                : Scoring.similarity(transcript, target.content().text());

        // 3. AI evaluation (optional, slow, paid).
        Optional<GeminiService.SpeechEvaluation> ai = Optional.empty();
        byte[] audio = request.audioBase64() == null || request.audioBase64().isBlank()
                ? null : decodeAudio(request.audioBase64());
        if (request.wantsEvaluation() && audio != null) {
            ai = geminiService.evaluatePronunciation(audio, request.audioMimeType(),
                    target.content().text(), target.language(), transcript);
        }

        BigDecimal finalScore = ai.map(GeminiService.SpeechEvaluation::score).orElse(transcriptScore);
        Boolean passed = finalScore == null ? Boolean.FALSE : Scoring.passed(finalScore);
        Optional<GeminiService.SpeechEvaluation> evaluation = ai;

        // 4. Persist.
        AttemptResponse saved = writeTx.execute(status -> {
            Session session = sessionRepository.getReferenceById(sessionId);
            Exercise exercise = exerciseRepository.getReferenceById(request.exerciseId());
            short attemptNumber = (short) (attemptRepository.findMaxAttemptNumber(sessionId,
                    request.exerciseId()) + 1);

            Attempt attempt = Attempt.builder()
                    .session(session)
                    .exercise(exercise)
                    .attemptNumber(attemptNumber)
                    .level((short) level)
                    .language(target.language())
                    .targetText(truncate(target.content().text(), 255))
                    .transcript(transcript)
                    .transcriptScore(transcriptScore)
                    .aiScore(evaluation.map(GeminiService.SpeechEvaluation::score).orElse(null))
                    .accuracyScore(finalScore)
                    .heardText(evaluation.map(e -> truncate(e.heard(), 255)).orElse(null))
                    .aiFeedback(evaluation.map(GeminiService.SpeechEvaluation::feedback)
                            .filter(f -> !f.isBlank()).orElse(null))
                    .aiTip(evaluation.map(e -> truncate(e.tip(), 255)).filter(t -> !t.isBlank()).orElse(null))
                    .evaluatedAt(evaluation.isPresent() ? LocalDateTime.now() : null)
                    .passed(passed)
                    .build();

            attempt = attemptRepository.save(attempt);
            log.debug("Attempt #{} session={} exercise={} L{} transcript={} ai={} final={} passed={}",
                    attemptNumber, sessionId, request.exerciseId(), level, transcriptScore,
                    attempt.getAiScore(), finalScore, passed);
            return mapper.toAttempt(attempt);
        });

        // 5. Voice diary (opt-in; never fails the attempt).
        if (audio != null && saved != null) {
            voiceDiary.consider(target.childId(), request.exerciseId(), level, target.language(), saved.id(),
                    finalScore, target.content().text(), audio, request.audioMimeType());
        }
        return saved;
    }

    private static byte[] decodeAudio(String base64) {
        String data = base64;
        int comma = data.indexOf(',');
        if (data.startsWith("data:") && comma > 0) {
            data = data.substring(comma + 1);
        }
        try {
            return Base64.getDecoder().decode(data.replaceAll("\\s", ""));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("audioBase64 is not valid base64");
        }
    }

    private static String truncate(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }
}
