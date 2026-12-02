package com.sparkfest.backend.dtos.attempt;

import jakarta.validation.constraints.*;

/**
 * One spoken try. Send the browser transcript and/or the recorded audio
 * (base64 WAV). The backend scores it — the client score is not trusted.
 */
public record SubmitAttemptRequest(
        @NotNull(message = "exerciseId is required") Long exerciseId,
        @Min(value = 1, message = "level must be 1–3") @Max(value = 3, message = "level must be 1–3") Integer level,
        @Size(max = 500) String transcript,
        /** Base64 audio (no data: prefix). Max ~2 MB encoded. */
        @Size(max = 2_800_000, message = "audio is too long") String audioBase64,
        String audioMimeType,
        /** false skips the Gemini evaluation for this attempt. */
        Boolean evaluate) {

    @AssertTrue(message = "Either transcript or audioBase64 must be provided")
    public boolean isHasContent() {
        return (transcript != null && !transcript.isBlank())
                || (audioBase64 != null && !audioBase64.isBlank());
    }

    public int levelOrDefault() {
        return level == null ? 1 : level;
    }

    public boolean wantsEvaluation() {
        return evaluate == null || evaluate;
    }
}
