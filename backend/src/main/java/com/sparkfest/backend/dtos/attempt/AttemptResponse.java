package com.sparkfest.backend.dtos.attempt;

import com.sparkfest.backend.models.Language;
import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Builder
public record AttemptResponse(
        Long id,
        Long sessionId,
        Long exerciseId,
        String targetWord,
        Integer level,
        Language language,
        String targetText,
        Short attemptNumber,
        String transcript,
        BigDecimal transcriptScore,
        BigDecimal aiScore,
        /** Final score: AI score when evaluated, otherwise transcript score. */
        BigDecimal accuracyScore,
        Boolean passed,
        /** True when Gemini evaluated the audio. */
        boolean evaluated,
        String heardText,
        String aiFeedback,
        String aiTip,
        LocalDateTime recordedAt,
        LocalDateTime evaluatedAt) {
}
