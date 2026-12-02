package com.sparkfest.backend.dtos.story;

import com.sparkfest.backend.models.Language;

import java.util.List;
import java.util.Map;

/**
 * A short read-along story. On pages with a word, LORO reads {@code before},
 * the child says {@code word} (shown as a picture), then LORO reads {@code after}.
 */
public record StoryResponse(String id, String category, String emoji, String title, Language language,
        boolean completed, List<Page> pages) {

    /**
     * @param targetWord English word, which the app uses to pick the word's picture
     * @param scene      picture-book layout for this page (background, props, LORO's pose), passed through as-is
     */
    public record Page(String before, String word, String after, Long exerciseId, String imageUrl,
            String emoji, String targetWord, Map<String, Object> scene) {
    }
}
