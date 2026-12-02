package com.sparkfest.backend.services;

import com.sparkfest.backend.dtos.exercise.CategoryResponse;
import com.sparkfest.backend.dtos.exercise.CreateExerciseRequest;
import com.sparkfest.backend.dtos.exercise.ExerciseResponse;
import com.sparkfest.backend.exceptions.ResourceNotFoundException;
import com.sparkfest.backend.mappers.DtoMapper;
import com.sparkfest.backend.models.Exercise;
import com.sparkfest.backend.models.ExerciseTranslation;
import com.sparkfest.backend.models.Language;
import com.sparkfest.backend.repositories.ExerciseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ExerciseService {

    private final ExerciseRepository exerciseRepository;
    private final DtoMapper mapper;

    @Transactional(readOnly = true)
    public Page<ExerciseResponse> listExercises(String category, Short difficulty, Language language,
            Pageable pageable) {
        String cat = category == null || category.isBlank() ? null : category.trim();
        return exerciseRepository.search(cat, difficulty, pageable)
                .map(e -> mapper.toExercise(e, language));
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getCategories() {
        return exerciseRepository.countByCategory().stream()
                .map(row -> new CategoryResponse((String) row[0], (Long) row[1]))
                .toList();
    }

    @Transactional(readOnly = true)
    public ExerciseResponse getExercise(Long id, Language language) {
        Exercise exercise = exerciseRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Exercise", id));
        return mapper.toExercise(exercise, language);
    }

    @Transactional
    public ExerciseResponse createExercise(CreateExerciseRequest r) {
        Exercise exercise = Exercise.builder()
                .targetWord(r.getTargetWord().trim())
                .nativeWord(r.getNativeWord())
                .phonemeFocus(r.getPhonemeFocus())
                .category(r.getCategory())
                .emoji(r.getEmoji())
                .difficulty(r.getDifficulty())
                .mediaUrl(r.getMediaUrl())
                .instructions(r.getInstructions())
                .level1Prompt(r.getLevel1Prompt())
                .level1Text(r.getLevel1Text())
                .level1ImageUrl(r.getLevel1ImageUrl())
                .level2Prompt(r.getLevel2Prompt())
                .level2Text(r.getLevel2Text())
                .level2ImageUrl(r.getLevel2ImageUrl())
                .level3Prompt(r.getLevel3Prompt())
                .level3Text(r.getLevel3Text())
                .level3ImageUrl(r.getLevel3ImageUrl())
                .build();

        CreateExerciseRequest.LevelTexts tl = r.getTagalog();
        if (tl != null) {
            exercise.getTranslations().add(ExerciseTranslation.builder()
                    .exercise(exercise)
                    .language(Language.TL)
                    .level1Prompt(tl.getLevel1Prompt())
                    .level1Text(tl.getLevel1Text())
                    .level2Prompt(tl.getLevel2Prompt())
                    .level2Text(tl.getLevel2Text())
                    .level3Prompt(tl.getLevel3Prompt())
                    .level3Text(tl.getLevel3Text())
                    .build());
        }
        return mapper.toExercise(exerciseRepository.save(exercise), Language.EN);
    }
}
