package com.sparkfest.backend.dtos.session;

import com.sparkfest.backend.dtos.attempt.AttemptResponse;
import com.sparkfest.backend.dtos.exercise.SessionExerciseResponse;
import com.sparkfest.backend.models.Language;
import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Builder
public record SessionDetailResponse(
        Long id,
        Long childId,
        String status,
        String mode,
        Language language,
        String speechLocale,
        Short stars,
        BigDecimal totalScore,
        LocalDateTime createdAt,
        LocalDateTime startedAt,
        LocalDateTime completedAt,
        List<SessionExerciseResponse> exercises,
        List<AttemptResponse> attempts) {
}
