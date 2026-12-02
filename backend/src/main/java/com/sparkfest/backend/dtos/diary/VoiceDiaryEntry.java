package com.sparkfest.backend.dtos.diary;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** One word + level in the voice diary, with its first and best recordings. */
public record VoiceDiaryEntry(Long exerciseId, String word, String emoji, int level, String targetText,
        String language, Clip first, Clip best) {

    public record Clip(Long id, BigDecimal score, LocalDateTime recordedAt) {
    }
}
