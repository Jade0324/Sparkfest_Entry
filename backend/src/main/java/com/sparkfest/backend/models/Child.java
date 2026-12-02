package com.sparkfest.backend.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "children")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Child {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 150)
    private String fullName;

    /** Optional; the profile screen asks for age instead. */
    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(name = "age")
    private Short age;

    /** Avatar key understood by the frontend, e.g. "fox", "panda". */
    @Column(name = "avatar", length = 32)
    private String avatar;

    @Enumerated(EnumType.STRING)
    @Column(name = "language", length = 4)
    private Language language;

    /** LORO playback speed for this child, 0.5 – 1.5. */
    @Column(name = "speech_rate")
    private Double speechRate;

    // ── Parent controls ──
    /** Words to practise per day (the Home goal ring). */
    @Column(name = "daily_goal_words")
    private Short dailyGoalWords;

    /** Soft daily time limit in minutes; null or 0 = no limit. */
    @Column(name = "daily_limit_minutes")
    private Short dailyLimitMinutes;

    /** Opt-in: keep the first and best recording of each word for the parent's voice diary. */
    @Column(name = "voice_diary")
    private Boolean voiceDiary;

    /** Parent agreed to sending recordings to the AI for scoring. Null = not asked yet. */
    @Column(name = "ai_consent")
    private Boolean aiConsent;

    /** LORO's nest scene, unlocked with stars. */
    @Column(name = "theme", length = 24)
    private String theme;

    @Column(name = "guardian_name", length = 150)
    private String guardianName;

    @Column(name = "guardian_contact", length = 50)
    private String guardianContact;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Language effectiveLanguage() {
        return Language.orDefault(language);
    }

    public int effectiveDailyGoal() {
        return dailyGoalWords == null || dailyGoalWords <= 0 ? 5 : dailyGoalWords;
    }

    public int effectiveDailyLimit() {
        return dailyLimitMinutes == null ? 0 : Math.max(0, dailyLimitMinutes);
    }

    public double effectiveSpeechRate() {
        return speechRate == null ? 0.85 : speechRate;
    }
}
