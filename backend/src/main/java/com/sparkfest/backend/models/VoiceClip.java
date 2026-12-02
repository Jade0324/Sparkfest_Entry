package com.sparkfest.backend.models;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A recording kept for the parent's voice diary (opt-in). Per child, word, level and
 * language there is at most one FIRST and one BEST clip, so parents can hear progress.
 * The audio itself lives on disk under {@code loro.voice-diary.dir}.
 */
@Entity
@Table(name = "voice_clips", indexes = @Index(columnList = "child_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VoiceClip {

    public enum Kind { FIRST, BEST }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "child_id", nullable = false)
    private Long childId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercise_id", nullable = false)
    private Exercise exercise;

    @Column(nullable = false)
    private short level;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 4)
    private Language language;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 8)
    private Kind kind;

    @Column(name = "attempt_id")
    private Long attemptId;

    @Column(precision = 5, scale = 2)
    private BigDecimal score;

    @Column(name = "target_text", length = 255)
    private String targetText;

    @Column(name = "file_name", nullable = false, length = 120)
    private String fileName;

    @Column(name = "mime_type", length = 40)
    private String mimeType;

    @Column(name = "recorded_at", nullable = false)
    private LocalDateTime recordedAt;
}
