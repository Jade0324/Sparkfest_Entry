package com.sparkfest.backend.services;

import com.sparkfest.backend.dtos.diary.VoiceDiaryEntry;
import com.sparkfest.backend.exceptions.ResourceNotFoundException;
import com.sparkfest.backend.models.*;
import com.sparkfest.backend.repositories.ChildRepository;
import com.sparkfest.backend.repositories.ExerciseRepository;
import com.sparkfest.backend.repositories.VoiceClipRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.*;

/**
 * The parent's voice diary: keeps the FIRST recording of each word/level and the BEST
 * one since, only for children whose parent switched it on. Files stay on this machine.
 */
@Slf4j
@Service
public class VoiceDiaryService {

    public record Audio(byte[] bytes, String mimeType) {
    }

    private final VoiceClipRepository clipRepository;
    private final ChildRepository childRepository;
    private final ExerciseRepository exerciseRepository;
    private final Path dir;

    public VoiceDiaryService(VoiceClipRepository clipRepository, ChildRepository childRepository,
            ExerciseRepository exerciseRepository,
            @Value("${loro.voice-diary.dir:${user.home}/.sparkfest/voice-diary}") String dir) {
        this.clipRepository = clipRepository;
        this.childRepository = childRepository;
        this.exerciseRepository = exerciseRepository;
        this.dir = Path.of(dir);
    }

    /** Called after every attempt with audio. Never throws: the diary must not break practice. */
    @Transactional
    public void consider(Long childId, Long exerciseId, int level, Language lang, Long attemptId,
            BigDecimal score, String targetText, byte[] audio, String mimeType) {
        try {
            Child child = childRepository.findById(childId).orElse(null);
            if (child == null || !Boolean.TRUE.equals(child.getVoiceDiary()) || audio == null || audio.length == 0
                    || score == null) {
                return;
            }
            short lv = (short) level;
            Optional<VoiceClip> first = clipRepository.findByChildIdAndExerciseIdAndLevelAndLanguageAndKind(
                    childId, exerciseId, lv, lang, VoiceClip.Kind.FIRST);
            if (first.isEmpty()) {
                save(childId, exerciseId, lv, lang, VoiceClip.Kind.FIRST, attemptId, score, targetText, audio, mimeType);
                return;
            }
            Optional<VoiceClip> best = clipRepository.findByChildIdAndExerciseIdAndLevelAndLanguageAndKind(
                    childId, exerciseId, lv, lang, VoiceClip.Kind.BEST);
            BigDecimal toBeat = best.map(VoiceClip::getScore).orElse(first.get().getScore());
            if (toBeat == null || score.compareTo(toBeat) > 0) {
                best.ifPresent(this::remove);
                save(childId, exerciseId, lv, lang, VoiceClip.Kind.BEST, attemptId, score, targetText, audio, mimeType);
            }
        } catch (Exception e) {
            log.warn("[VoiceDiary] could not save clip for child {}: {}", childId, e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<VoiceDiaryEntry> list(Long childId) {
        Map<String, VoiceClip[]> grouped = new LinkedHashMap<>();
        for (VoiceClip c : clipRepository.findByChildId(childId)) {
            String key = c.getExercise().getId() + "|" + c.getLevel() + "|" + c.getLanguage();
            VoiceClip[] pair = grouped.computeIfAbsent(key, k -> new VoiceClip[2]);
            pair[c.getKind() == VoiceClip.Kind.FIRST ? 0 : 1] = c;
        }
        List<VoiceDiaryEntry> entries = new ArrayList<>();
        for (VoiceClip[] pair : grouped.values()) {
            VoiceClip any = pair[0] != null ? pair[0] : pair[1];
            Exercise ex = any.getExercise();
            entries.add(new VoiceDiaryEntry(ex.getId(), ex.displayWord(any.getLanguage()), ex.getEmoji(),
                    any.getLevel(), any.getTargetText(), any.getLanguage().name(), clip(pair[0]), clip(pair[1])));
        }
        // Words with a "best" (i.e. visible progress) first, newest first
        entries.sort(Comparator.comparing((VoiceDiaryEntry e) -> e.best() == null)
                .thenComparing(e -> e.best() != null ? e.best().recordedAt() : e.first().recordedAt(),
                        Comparator.reverseOrder()));
        return entries;
    }

    @Transactional(readOnly = true)
    public Audio audio(Long childId, Long clipId) {
        VoiceClip clip = clipRepository.findByIdAndChildId(clipId, childId)
                .orElseThrow(() -> ResourceNotFoundException.of("Voice clip", clipId));
        try {
            return new Audio(Files.readAllBytes(dir.resolve(clip.getFileName())),
                    clip.getMimeType() == null ? "audio/wav" : clip.getMimeType());
        } catch (IOException e) {
            throw new ResourceNotFoundException("Recording file for clip " + clipId + " is missing");
        }
    }

    @Transactional
    public int deleteAll(Long childId) {
        List<VoiceClip> clips = clipRepository.findByChildId(childId);
        clips.forEach(this::remove);
        return clips.size();
    }

    private void save(Long childId, Long exerciseId, short level, Language lang, VoiceClip.Kind kind,
            Long attemptId, BigDecimal score, String targetText, byte[] audio, String mimeType) throws IOException {
        String ext = mimeType != null && mimeType.contains("webm") ? ".webm" : mimeType != null && mimeType.contains("ogg") ? ".ogg" : ".wav";
        String fileName = childId + "/" + UUID.randomUUID() + ext;
        Path file = dir.resolve(fileName);
        Files.createDirectories(file.getParent());
        Files.write(file, audio);
        clipRepository.save(VoiceClip.builder()
                .childId(childId)
                .exercise(exerciseRepository.getReferenceById(exerciseId))
                .level(level).language(lang).kind(kind).attemptId(attemptId).score(score)
                .targetText(targetText)
                .fileName(fileName)
                .mimeType(mimeType == null ? "audio/wav" : mimeType.split(";")[0])
                .recordedAt(LocalDateTime.now())
                .build());
    }

    private static VoiceDiaryEntry.Clip clip(VoiceClip c) {
        return c == null ? null : new VoiceDiaryEntry.Clip(c.getId(), c.getScore(), c.getRecordedAt());
    }

    private void remove(VoiceClip c) {
        try {
            Files.deleteIfExists(dir.resolve(c.getFileName()));
        } catch (IOException e) {
            log.warn("[VoiceDiary] could not delete {}: {}", c.getFileName(), e.getMessage());
        }
        clipRepository.delete(c);
    }
}
