package com.sparkfest.backend.models;

/** What the child sees and must say for one level of an exercise, in one language. */
public record LevelContent(int level, String label, String prompt, String text, String imageUrl) {

    public static final int MIN_LEVEL = 1;
    public static final int MAX_LEVEL = 3;

    public static String labelFor(int level) {
        return switch (level) {
            case 1 -> "Word";
            case 2 -> "Phrase";
            default -> "Sentence";
        };
    }
}
