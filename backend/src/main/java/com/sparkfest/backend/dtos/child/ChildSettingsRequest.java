package com.sparkfest.backend.dtos.child;

import com.sparkfest.backend.models.Language;
import jakarta.validation.constraints.*;

/** PATCH /children/{id}/settings — every field optional; null means "leave as is". */
public record ChildSettingsRequest(
        Language language,
        @DecimalMin(value = "0.5", message = "speechRate must be 0.5–1.5")
        @DecimalMax(value = "1.5", message = "speechRate must be 0.5–1.5") Double speechRate,
        @Min(value = 1, message = "dailyGoalWords must be 1–30") @Max(value = 30, message = "dailyGoalWords must be 1–30") Short dailyGoalWords,
        @Min(value = 0, message = "dailyLimitMinutes must be 0–120") @Max(value = 120, message = "dailyLimitMinutes must be 0–120") Short dailyLimitMinutes,
        Boolean voiceDiary,
        Boolean aiConsent,
        @Pattern(regexp = "[a-z-]{1,24}", message = "unknown theme") String theme) {
}
