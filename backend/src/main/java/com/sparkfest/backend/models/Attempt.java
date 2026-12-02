package com.sparkfest.backend.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** One spoken try at one level of one exercise. */
@Entity
@Table(name = "attempts", indexes = {
        @Index(name = "idx_attempts_session_exercise", columnList = "session_id, exercise_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Attempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private Session session;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exercise_id", nullable = false)
    private Exercise exercise;

    @Column(name = "attempt_number", nullable = false)
    @Builder.Default
    private Short attemptNumber = 1;

    /** 1 = word, 2 = phrase, 3 = sentence. Legacy rows are backfilled by the seeder. */
    @Column(name = "level")
    private Short level;

    @Enumerated(EnumType.STRING)
    @Column(name = "language", length = 4)
    private Language language;

    /** The exact text the child was asked to say. */
    @Column(name = "target_text", length = 255)
    private String targetText;

    @Column(name = "audio_url", length = 512)
    private String audioUrl;

    /** What the browser's speech recognition heard. */
    @Column(name = "transcript", columnDefinition = "TEXT")
    private String transcript;

    /** Text similarity between transcript and target (0–100). */
    @Column(name = "transcript_score", precision = 5, scale = 2)
    private BigDecimal transcriptScore;

    /** Gemini pronunciation score from the audio (0–100), when evaluated. */
    @Column(name = "ai_score", precision = 5, scale = 2)
    private BigDecimal aiScore;

    /** Final score used for pass/fail: AI score when available, else transcript score. */
    @Column(name = "accuracy_score", precision = 5, scale = 2)
    private BigDecimal accuracyScore;

    /** What Gemini heard the child say. */
    @Column(name = "heard_text", length = 255)
    private String heardText;

    @Column(name = "ai_feedback", columnDefinition = "TEXT")
    private String aiFeedback;

    /** Short articulation tip from Gemini, e.g. "Close your lips for the B sound". */
    @Column(name = "ai_tip", length = 255)
    private String aiTip;

    @Column(name = "ai_feedback_audio_url", length = 512)
    private String aiFeedbackAudioUrl;

    @Column(name = "passed")
    private Boolean passed;

    @Column(name = "recorded_at", nullable = false)
    @Builder.Default
    private LocalDateTime recordedAt = LocalDateTime.now();

    @Column(name = "evaluated_at")
    private LocalDateTime evaluatedAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public int effectiveLevel() {
        return level == null ? 1 : level;
    }

    public Language effectiveLanguage() {
        return Language.orDefault(language);
    }
}
