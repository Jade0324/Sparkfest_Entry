package com.sparkfest.backend.dtos.dictionary;

import com.sparkfest.backend.models.Language;
import lombok.Builder;

import java.math.BigDecimal;
import java.util.List;

@Builder
public record DictionaryResponse(
        Long childId,
        Language language,
        int totalWords,
        int practicedWords,
        int learningWords,
        int masteredWords,
        int highPriorityCount,
        BigDecimal averageScore,
        List<DictionaryEntryResponse> entries) {
}
