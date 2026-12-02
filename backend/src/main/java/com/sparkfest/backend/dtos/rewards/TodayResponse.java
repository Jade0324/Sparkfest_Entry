package com.sparkfest.backend.dtos.rewards;

/** Today's activity against the parent's daily goal and limit. */
public record TodayResponse(
        int wordsPracticed,
        int goalWords,
        boolean goalReached,
        /** Approximate minutes practised today. */
        int minutes,
        /** 0 = no limit. */
        int limitMinutes,
        boolean overLimit,
        QuestResponse quest) {
}
