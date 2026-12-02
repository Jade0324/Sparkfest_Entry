package com.sparkfest.backend.dtos.session;

import com.sparkfest.backend.models.Language;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/**
 * Start a practice session. Give {@code exerciseIds} to practise specific words;
 * omit them (or send an empty list) and LORO picks {@code count} words for the
 * child ("Practice for me").
 */
public record StartSessionRequest(
        @NotNull(message = "childId is required") Long childId,
        List<Long> exerciseIds,
        @Min(value = 1, message = "count must be 1–10") @Max(value = 10, message = "count must be 1–10") Integer count,
        /** Overrides the child's preferred language for this session. */
        Language language) {
}
