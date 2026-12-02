package com.sparkfest.backend.services;

import com.sparkfest.backend.dtos.story.StoryResponse;
import com.sparkfest.backend.exceptions.ResourceNotFoundException;
import com.sparkfest.backend.models.Exercise;
import com.sparkfest.backend.models.Language;
import com.sparkfest.backend.repositories.ExerciseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Read-along stories from {@code seed/stories.json}, with word slots resolved to exercises. */
@Service
@RequiredArgsConstructor
public class StoryService {

    /** {@code scene} is an opaque picture-book layout for the app (background, props, LORO's pose). */
    record SeedPage(String en, String tl, String word, Map<String, Object> scene) {
    }

    record SeedStory(String id, String category, String emoji, Map<String, String> title, List<SeedPage> pages) {
    }

    private final ExerciseRepository exerciseRepository;
    private final JsonMapper json;
    private volatile List<SeedStory> stories;

    @Transactional(readOnly = true)
    public List<StoryResponse> list(Language lang, Set<String> completed) {
        Map<String, Exercise> words = exercisesByWord();
        return seeds().stream().map(s -> toResponse(s, lang, words, completed.contains(s.id()))).toList();
    }

    @Transactional(readOnly = true)
    public StoryResponse get(String id, Language lang, boolean completed) {
        SeedStory story = seeds().stream().filter(s -> s.id().equals(id)).findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Story " + id + " not found"));
        return toResponse(story, lang, exercisesByWord(), completed);
    }

    public boolean exists(String id) {
        return seeds().stream().anyMatch(s -> s.id().equals(id));
    }

    private StoryResponse toResponse(SeedStory s, Language language, Map<String, Exercise> words, boolean completed) {
        Language lang = Language.orDefault(language);
        List<StoryResponse.Page> pages = s.pages().stream().map(p -> {
            String text = Objects.requireNonNullElse(lang == Language.TL && p.tl() != null ? p.tl() : p.en(), "");
            Exercise ex = p.word() == null ? null : words.get(p.word().toLowerCase(Locale.ROOT));
            int slot = text.indexOf("{}");
            if (ex == null || slot < 0) {
                return new StoryResponse.Page(text.replace("{}", p.word() == null ? "" : p.word()).trim(),
                        null, null, null, null, null, null, p.scene());
            }
            return new StoryResponse.Page(text.substring(0, slot).trim(), ex.displayWord(lang),
                    text.substring(slot + 2).trim(), ex.getId(), ex.levelFor(lang, 1).imageUrl(), ex.getEmoji(),
                    ex.getTargetWord(), p.scene());
        }).toList();
        String title = s.title().getOrDefault(lang.name(), s.title().get("EN"));
        return new StoryResponse(s.id(), s.category(), s.emoji(), title, lang, completed, pages);
    }

    private Map<String, Exercise> exercisesByWord() {
        return exerciseRepository.findAllActiveWithTranslations().stream()
                .collect(Collectors.toMap(e -> e.getTargetWord().toLowerCase(Locale.ROOT), Function.identity(),
                        (a, b) -> a));
    }

    private List<SeedStory> seeds() {
        if (stories == null) {
            try (InputStream in = new ClassPathResource("seed/stories.json").getInputStream()) {
                stories = json.readValue(in, new TypeReference<List<SeedStory>>() {
                });
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }
        return stories;
    }
}
