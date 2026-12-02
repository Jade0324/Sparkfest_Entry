package com.sparkfest.backend.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Stars earned outside practice sessions: daily quest chests and finished stories.
 * {@code (child, type, refKey)} is unique, so a reward can't be claimed twice.
 */
@Entity
@Table(name = "reward_events",
        uniqueConstraints = @UniqueConstraint(columnNames = { "child_id", "type", "ref_key" }))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RewardEvent {

    public enum Type { QUEST, STORY }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "child_id", nullable = false)
    private Long childId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Type type;

    /** QUEST: the date; STORY: "storyId|LANG|date". */
    @Column(name = "ref_key", nullable = false, length = 80)
    private String refKey;

    @Column(nullable = false)
    private short stars;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
