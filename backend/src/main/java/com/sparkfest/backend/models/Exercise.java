package com.sparkfest.backend.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * One target word with three progressive levels: L1 word → L2 phrase → L3 sentence.
 * English content lives on this entity; other languages live in {@link ExerciseTranslation}.
 */
@Entity
@Table(name = "exercises")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Exercise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "target_word", nullable = false, length = 120)
    private String targetWord;

    /** The word in Tagalog, e.g. "Aso". */
    @Column(name = "native_word")
    private String nativeWord;

    @Column(name = "phoneme_focus", length = 60)
    private String phonemeFocus;

    /** e.g. "Animals", "Fruits", "Things". */
    @Column(name = "category", length = 60)
    private String category;

    /** English word split into parts for hints, e.g. "Ba·na·na". */
    @Column(name = "syllables", length = 60)
    private String syllables;

    /** Fallback illustration when a level has no image. */
    @Column(name = "emoji", length = 16)
    private String emoji;

    @Builder.Default
    @Column(nullable = false)
    private Short difficulty = 1; // 1–5

    @Column(columnDefinition = "TEXT")
    private String instructions;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    // ── Level 1 — Word ─────────────────────────────────────
    @Column(name = "level1_prompt", length = 255)
    private String level1Prompt;
    @Column(name = "level1_text", length = 120)
    private String level1Text;
    @Column(name = "level1_image_url", length = 512)
    private String level1ImageUrl;

    // ── Level 2 — Phrase ───────────────────────────────────
    @Column(name = "level2_prompt", length = 255)
    private String level2Prompt;
    @Column(name = "level2_text", length = 255)
    private String level2Text;
    @Column(name = "level2_image_url", length = 512)
    private String level2ImageUrl;

    // ── Level 3 — Sentence ─────────────────────────────────
    @Column(name = "level3_prompt", length = 255)
    private String level3Prompt;
    @Column(name = "level3_text", length = 255)
    private String level3Text;
    @Column(name = "level3_image_url", length = 512)
    private String level3ImageUrl;

    /** Legacy single image, used as a last-resort fallback. */
    @Column(name = "media_url", length = 512)
    private String mediaUrl;

    @OneToMany(mappedBy = "exercise", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    private List<ExerciseTranslation> translations = new ArrayList<>();

    @OneToMany(mappedBy = "exercise", fetch = FetchType.LAZY)
    @Builder.Default
    private List<SessionExercise> sessionExercises = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ── Level resolution ───────────────────────────────────

    public Optional<ExerciseTranslation> translation(Language language) {
        if (language == null || language == Language.EN) {
            return Optional.empty();
        }
        return translations.stream().filter(t -> t.getLanguage() == language).findFirst();
    }

    /** The word as shown to a child practising in {@code language}. */
    public String displayWord(Language language) {
        return levelFor(language, 1).text();
    }

    /**
     * Resolves prompt/target/image for a level, falling back field-by-field to
     * English and then to sensible defaults so a half-filled exercise still works.
     */
    public LevelContent levelFor(Language language, int level) {
        int lv = Math.max(LevelContent.MIN_LEVEL, Math.min(LevelContent.MAX_LEVEL, level));
        Optional<ExerciseTranslation> tr = translation(language);

        String prompt = tr.map(t -> t.prompt(lv)).filter(Exercise::hasText).orElse(null);
        String text = tr.map(t -> t.text(lv)).filter(Exercise::hasText).orElse(null);

        if (text == null && language == Language.TL && lv == 1 && hasText(nativeWord)) {
            text = nativeWord;
        }
        if (prompt == null) {
            prompt = firstText(englishPrompt(lv), lv == 1 ? "What is this?" : "Can you say it?");
        }
        if (text == null) {
            text = firstText(englishText(lv), targetWord);
        }
        return new LevelContent(lv, LevelContent.labelFor(lv), prompt, text, imageFor(lv));
    }

    /** The level-1 word split into parts ("Ba·na·na"), in {@code language}. */
    public String syllablesFor(Language language) {
        if (language == Language.TL) {
            return translation(language).map(ExerciseTranslation::getSyllables).filter(Exercise::hasText)
                    .orElse(displayWord(language));
        }
        return hasText(syllables) ? syllables : displayWord(Language.EN);
    }

    public List<LevelContent> levels(Language language) {
        return List.of(levelFor(language, 1), levelFor(language, 2), levelFor(language, 3));
    }

    private String englishPrompt(int level) {
        return switch (level) {
            case 1 -> level1Prompt;
            case 2 -> level2Prompt;
            default -> level3Prompt;
        };
    }

    private String englishText(int level) {
        return switch (level) {
            case 1 -> level1Text;
            case 2 -> level2Text;
            default -> level3Text;
        };
    }

    private String imageFor(int level) {
        return switch (level) {
            case 1 -> firstText(level1ImageUrl, mediaUrl);
            case 2 -> firstText(level2ImageUrl, level1ImageUrl, mediaUrl);
            default -> firstText(level3ImageUrl, level2ImageUrl, level1ImageUrl, mediaUrl);
        };
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    private static String firstText(String... candidates) {
        for (String c : candidates) {
            if (hasText(c)) {
                return c;
            }
        }
        return null;
    }
}
