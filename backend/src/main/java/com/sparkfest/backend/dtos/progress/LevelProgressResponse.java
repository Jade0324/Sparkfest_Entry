package com.sparkfest.backend.dtos.progress;

import java.math.BigDecimal;

public record LevelProgressResponse(
        int level,
        String label,
        String text,
        int attempts,
        BigDecimal bestScore,
        BigDecimal latestScore,
        boolean passed) {
}
