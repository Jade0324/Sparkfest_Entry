package com.sparkfest.backend.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** One practice run for a child over an ordered list of exercises. */
@Entity
@Table(name = "sessions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Session {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "child_id", nullable = false)
    private Long childId;

    // nullable = true so sessions can exist without a therapist assigned yet
    @Column(name = "therapist_id")
    private Long therapistId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private SessionStatus status = SessionStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(name = "language", length = 4)
    private Language language;

    @Enumerated(EnumType.STRING)
    @Column(name = "mode", length = 12)
    private SessionMode mode;

    /** 0–3 stars awarded on completion. */
    @Column(name = "stars")
    private Short stars;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "total_score", precision = 5, scale = 2)
    private BigDecimal totalScore;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("sequenceOrder ASC")
    @Builder.Default
    private List<SessionExercise> sessionExercises = new ArrayList<>();

    @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("id ASC")
    @Builder.Default
    private List<Attempt> attempts = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public void start() {
        this.status = SessionStatus.IN_PROGRESS;
        this.startedAt = LocalDateTime.now();
    }

    public void complete(BigDecimal computedScore, short earnedStars) {
        this.status = SessionStatus.COMPLETED;
        this.completedAt = LocalDateTime.now();
        this.totalScore = computedScore;
        this.stars = earnedStars;
    }

    public void cancel() {
        this.status = SessionStatus.CANCELLED;
        this.completedAt = LocalDateTime.now();
    }

    public boolean isOpen() {
        return status == SessionStatus.IN_PROGRESS || status == SessionStatus.PENDING;
    }

    public Language effectiveLanguage() {
        return Language.orDefault(language);
    }

    public enum SessionStatus {
        PENDING, IN_PROGRESS, COMPLETED, CANCELLED
    }

    /** MANUAL = child picked the words; SMART = "Practice for me" picked them. */
    public enum SessionMode {
        MANUAL, SMART
    }
}
