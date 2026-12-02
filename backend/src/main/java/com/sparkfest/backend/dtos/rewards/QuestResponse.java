package com.sparkfest.backend.dtos.rewards;

import java.time.LocalDate;

/**
 * Today's quest. {@code kind}: WORDS (practise N words), PERFECT (N scores of 90+),
 * NEW_WORD (try a word you've never said), SENTENCES (pass N sentences), STORY (finish a story).
 */
public record QuestResponse(LocalDate date, String kind, int target, int progress, boolean complete,
        boolean claimed, int rewardStars) {
}
