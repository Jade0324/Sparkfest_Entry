package com.sparkfest.backend.models;

/**
 * Practice language. A child practises in exactly one language at a time
 * (the "language separation" guardrail): prompts, targets, LORO's voice and
 * speech recognition all follow it.
 */
public enum Language {
    EN("en-US", "English"),
    TL("fil-PH", "Filipino (Tagalog)");

    private final String speechLocale;
    private final String displayName;

    Language(String speechLocale, String displayName) {
        this.speechLocale = speechLocale;
        this.displayName = displayName;
    }

    public String speechLocale() {
        return speechLocale;
    }

    public String displayName() {
        return displayName;
    }

    /** Null-safe: legacy rows without a language are English. */
    public static Language orDefault(Language language) {
        return language == null ? EN : language;
    }
}
