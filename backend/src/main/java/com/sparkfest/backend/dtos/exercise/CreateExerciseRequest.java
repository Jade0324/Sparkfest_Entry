package com.sparkfest.backend.dtos.exercise;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class CreateExerciseRequest {

    @NotBlank(message = "targetWord is required")
    private String targetWord;

    /** Tagalog word, e.g. "Aso". */
    private String nativeWord;
    private String phonemeFocus;
    private String category;
    private String emoji;

    @NotNull(message = "difficulty is required")
    @Min(1)
    @Max(5)
    private Short difficulty;

    private String mediaUrl;
    private String instructions;

    // English levels
    private String level1Prompt;
    private String level1Text;
    private String level1ImageUrl;
    private String level2Prompt;
    private String level2Text;
    private String level2ImageUrl;
    private String level3Prompt;
    private String level3Text;
    private String level3ImageUrl;

    /** Optional Tagalog levels. */
    @Valid
    private LevelTexts tagalog;

    @Data
    public static class LevelTexts {
        private String level1Prompt;
        private String level1Text;
        private String level2Prompt;
        private String level2Text;
        private String level3Prompt;
        private String level3Text;
    }
}
