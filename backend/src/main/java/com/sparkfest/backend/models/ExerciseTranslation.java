package com.sparkfest.backend.models;

import jakarta.persistence.*;
import lombok.*;

/** Level prompts/targets for one exercise in a non-default language. */
@Entity
@Table(name = "exercise_translations",
        uniqueConstraints = @UniqueConstraint(columnNames = { "exercise_id", "language" }))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExerciseTranslation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exercise_id", nullable = false)
    private Exercise exercise;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 4)
    private Language language;

    @Column(name = "level1_prompt", length = 255)
    private String level1Prompt;
    @Column(name = "level1_text", length = 255)
    private String level1Text;
    @Column(name = "level2_prompt", length = 255)
    private String level2Prompt;
    @Column(name = "level2_text", length = 255)
    private String level2Text;
    @Column(name = "level3_prompt", length = 255)
    private String level3Prompt;
    @Column(name = "level3_text", length = 255)
    private String level3Text;

    @Column(name = "syllables", length = 60)
    private String syllables;

    public String prompt(int level) {
        return switch (level) {
            case 1 -> level1Prompt;
            case 2 -> level2Prompt;
            default -> level3Prompt;
        };
    }

    public String text(int level) {
        return switch (level) {
            case 1 -> level1Text;
            case 2 -> level2Text;
            default -> level3Text;
        };
    }
}
