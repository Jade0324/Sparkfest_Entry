package com.sparkfest.backend.models;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ExerciseLevelTest {

    private Exercise bird() {
        Exercise e = Exercise.builder()
                .targetWord("Bird").nativeWord("Ibon")
                .level1Prompt("What animal is this?").level1Text("Bird").level1ImageUrl("/words/bird1.webp")
                .level2Prompt("What is the bird doing?").level2Text("Bird is flying").level2ImageUrl("/words/bird2.webp")
                .level3Prompt("Say a sentence").level3Text("The bird is in the tree")
                .build();
        e.getTranslations().add(ExerciseTranslation.builder().exercise(e).language(Language.TL)
                .level1Prompt("Anong hayop ito?").level1Text("Ibon")
                .level2Prompt("Ano ang ginagawa ng ibon?").level2Text("Lumilipad ang ibon")
                .build());
        return e;
    }

    @Test
    void englishLevelsComeFromTheEntity() {
        LevelContent l2 = bird().levelFor(Language.EN, 2);
        assertEquals("Bird is flying", l2.text());
        assertEquals("Phrase", l2.label());
    }

    @Test
    void tagalogUsesTranslationAndFallsBackPerField() {
        Exercise e = bird();
        assertEquals("Lumilipad ang ibon", e.levelFor(Language.TL, 2).text());
        // Level 3 has no Tagalog text → English fallback rather than nothing
        assertEquals("The bird is in the tree", e.levelFor(Language.TL, 3).text());
        assertEquals("Ibon", e.displayWord(Language.TL));
    }

    @Test
    void imagesFallBackToPreviousLevel() {
        assertEquals("/words/bird2.webp", bird().levelFor(Language.EN, 3).imageUrl());
    }

    @Test
    void levelIsClamped() {
        assertEquals(3, bird().levelFor(Language.EN, 9).level());
        assertEquals(1, bird().levelFor(Language.EN, 0).level());
    }
}
