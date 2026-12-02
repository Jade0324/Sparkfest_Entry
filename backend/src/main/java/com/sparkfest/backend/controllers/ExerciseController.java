package com.sparkfest.backend.controllers;

import com.sparkfest.backend.dtos.exercise.CategoryResponse;
import com.sparkfest.backend.dtos.exercise.CreateExerciseRequest;
import com.sparkfest.backend.dtos.exercise.ExerciseResponse;
import com.sparkfest.backend.models.Language;
import com.sparkfest.backend.services.ExerciseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/exercises")
@RequiredArgsConstructor
public class ExerciseController {

    private final ExerciseService exerciseService;

    /** GET /api/v1/exercises?category=Animals&difficulty=1&lang=TL&page=0&size=20 (active only). */
    @GetMapping
    public Page<ExerciseResponse> listExercises(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Short difficulty,
            @RequestParam(required = false) Language lang,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 200),
                Sort.by("difficulty", "targetWord"));
        return exerciseService.listExercises(category, difficulty, lang, pageable);
    }

    /** GET /api/v1/exercises/categories → [{category, wordCount}] */
    @GetMapping("/categories")
    public List<CategoryResponse> getCategories() {
        return exerciseService.getCategories();
    }

    @GetMapping("/{id}")
    public ExerciseResponse getExercise(@PathVariable Long id, @RequestParam(required = false) Language lang) {
        return exerciseService.getExercise(id, lang);
    }

    @PostMapping
    public ResponseEntity<ExerciseResponse> createExercise(@Valid @RequestBody CreateExerciseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(exerciseService.createExercise(request));
    }
}
