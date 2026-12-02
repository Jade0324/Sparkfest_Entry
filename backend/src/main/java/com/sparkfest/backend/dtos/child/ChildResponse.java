package com.sparkfest.backend.dtos.child;

import com.sparkfest.backend.models.Language;
import lombok.Builder;

import java.time.LocalDateTime;

@Builder
public record ChildResponse(
        Long id,
        String name,
        Short age,
        String avatar,
        Language language,
        String speechLocale,
        double speechRate,
        int dailyGoalWords,
        int dailyLimitMinutes,
        boolean voiceDiary,
        /** null = the parent hasn't been asked yet. */
        Boolean aiConsent,
        String theme,
        LocalDateTime createdAt) {
}
