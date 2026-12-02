package com.sparkfest.backend.dtos.rewards;

/** Result of claiming a quest chest or finishing a story. */
public record RewardResponse(int starsEarned, boolean firstTime, long totalStars) {
}
