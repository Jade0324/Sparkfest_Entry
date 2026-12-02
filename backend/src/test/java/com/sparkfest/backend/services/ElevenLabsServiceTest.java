package com.sparkfest.backend.services;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ElevenLabsServiceTest {

    @Test
    void groupsCharacterTimingsIntoWords() throws Exception {
        var alignment = JsonMapper.builder().build().readTree("""
                {"characters": ["H","i","!"," ","L","O"," "," ","Y","o"],
                 "character_start_times_seconds": [0.0,0.1,0.2,0.3,0.4,0.5,0.6,0.65,0.7,0.8],
                 "character_end_times_seconds":   [0.1,0.2,0.3,0.4,0.5,0.6,0.65,0.7,0.8,0.9]}
                """);
        List<ElevenLabsService.WordTiming> words = ElevenLabsService.toWords(alignment);
        assertThat(words).extracting(ElevenLabsService.WordTiming::text).containsExactly("Hi!", "LO", "Yo");
        assertThat(words.get(0).start()).isEqualTo(0.0);
        assertThat(words.get(0).end()).isEqualTo(0.3);
        assertThat(words.get(2).start()).isEqualTo(0.7);
    }

    @Test
    void notConfiguredWithoutKey() {
        var svc = new ElevenLabsService(JsonMapper.builder().build(), "", true, "v", "m1", "m2", 1000, 5, 2);
        assertThat(svc.isConfigured()).isFalse();
        assertThat(svc.canAfford("hello", null)).isFalse();
    }
}
