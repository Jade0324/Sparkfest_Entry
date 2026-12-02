package com.sparkfest.backend.controllers;

import com.sparkfest.backend.dtos.child.ChildRequest;
import com.sparkfest.backend.dtos.child.ChildResponse;
import com.sparkfest.backend.dtos.child.ChildSettingsRequest;
import com.sparkfest.backend.dtos.diary.VoiceDiaryEntry;
import com.sparkfest.backend.dtos.report.ReportResponse;
import com.sparkfest.backend.dtos.rewards.RewardResponse;
import com.sparkfest.backend.dtos.rewards.TodayResponse;
import com.sparkfest.backend.dtos.story.StoryResponse;
import com.sparkfest.backend.dtos.dashboard.DashboardResponse;
import com.sparkfest.backend.dtos.dictionary.DictionaryResponse;
import com.sparkfest.backend.dtos.exercise.ExerciseResponse;
import com.sparkfest.backend.mappers.DtoMapper;
import com.sparkfest.backend.models.Language;
import com.sparkfest.backend.services.ChildService;
import com.sparkfest.backend.services.DashboardService;
import com.sparkfest.backend.services.ProgressService;
import com.sparkfest.backend.services.ReportService;
import com.sparkfest.backend.services.RewardService;
import com.sparkfest.backend.services.StoryService;
import com.sparkfest.backend.services.VoiceDiaryService;
import com.sparkfest.backend.exceptions.ResourceNotFoundException;
import org.springframework.http.HttpHeaders;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Child profiles and everything computed per child. */
@RestController
@RequestMapping("/api/v1/children")
@RequiredArgsConstructor
public class ChildController {

    private final ChildService childService;
    private final DashboardService dashboardService;
    private final ProgressService progressService;
    private final RewardService rewardService;
    private final ReportService reportService;
    private final StoryService storyService;
    private final VoiceDiaryService voiceDiaryService;
    private final DtoMapper mapper;

    @GetMapping
    public List<ChildResponse> list() {
        return childService.list();
    }

    @GetMapping("/{childId}")
    public ChildResponse get(@PathVariable Long childId) {
        return childService.get(childId);
    }

    @PostMapping
    public ResponseEntity<ChildResponse> create(@Valid @RequestBody ChildRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(childService.create(request));
    }

    @PutMapping("/{childId}")
    public ChildResponse update(@PathVariable Long childId, @Valid @RequestBody ChildRequest request) {
        return childService.update(childId, request);
    }

    @DeleteMapping("/{childId}")
    public ResponseEntity<Void> delete(@PathVariable Long childId) {
        childService.deactivate(childId);
        return ResponseEntity.noContent().build();
    }

    /** Home + Progress screen data. */
    @GetMapping("/{childId}/dashboard")
    public DashboardResponse dashboard(@PathVariable Long childId) {
        return dashboardService.getDashboard(childId);
    }

    /** The child's word book. {@code lang} defaults to the child's language. */
    @GetMapping("/{childId}/dictionary")
    public DictionaryResponse dictionary(@PathVariable Long childId,
            @RequestParam(required = false) Language lang) {
        Language language = lang != null ? lang : childService.requireActive(childId).effectiveLanguage();
        return progressService.dictionary(childId, language);
    }

    /** What "Practice for me" would pick right now. */
    @GetMapping("/{childId}/recommendations")
    @Transactional(readOnly = true)
    public List<ExerciseResponse> recommendations(@PathVariable Long childId,
            @RequestParam(defaultValue = "3") int count,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Language lang) {
        Language language = lang != null ? lang : childService.requireActive(childId).effectiveLanguage();
        return progressService.recommend(childId, language, Math.min(Math.max(count, 1), 10), category)
                .stream().map(e -> mapper.toExercise(e, language)).toList();
    }

    // ── Parent controls ─────────────────────────────────────

    /** Partial update: language, speed, daily goal/limit, voice diary, AI consent, nest theme. */
    @PatchMapping("/{childId}/settings")
    public ChildResponse updateSettings(@PathVariable Long childId, @Valid @RequestBody ChildSettingsRequest request) {
        return childService.updateSettings(childId, request);
    }

    /** Weekly report for the parent corner. */
    @GetMapping("/{childId}/report")
    public ReportResponse report(@PathVariable Long childId, @RequestParam(defaultValue = "7") int days) {
        return reportService.weekly(childId, Math.min(Math.max(days, 1), 31));
    }

    // ── Rewards ─────────────────────────────────────────────

    /** Today's goal, time used and quest. */
    @GetMapping("/{childId}/today")
    public TodayResponse today(@PathVariable Long childId) {
        return rewardService.today(childId);
    }

    /** Open today's quest chest. 409 if the quest isn't finished. */
    @PostMapping("/{childId}/quest/claim")
    public RewardResponse claimQuest(@PathVariable Long childId) {
        return rewardService.claimQuest(childId);
    }

    // ── Stories ─────────────────────────────────────────────

    @GetMapping("/{childId}/stories")
    public List<StoryResponse> stories(@PathVariable Long childId, @RequestParam(required = false) Language lang) {
        Language language = lang != null ? lang : childService.requireActive(childId).effectiveLanguage();
        return storyService.list(language, rewardService.completedStories(childId));
    }

    @GetMapping("/{childId}/stories/{storyId}")
    public StoryResponse story(@PathVariable Long childId, @PathVariable String storyId,
            @RequestParam(required = false) Language lang) {
        Language language = lang != null ? lang : childService.requireActive(childId).effectiveLanguage();
        return storyService.get(storyId, language, rewardService.completedStories(childId).contains(storyId));
    }

    @PostMapping("/{childId}/stories/{storyId}/complete")
    public RewardResponse completeStory(@PathVariable Long childId, @PathVariable String storyId,
            @RequestParam(required = false) Language lang) {
        if (!storyService.exists(storyId)) {
            throw new ResourceNotFoundException("Story " + storyId + " not found");
        }
        Language language = lang != null ? lang : childService.requireActive(childId).effectiveLanguage();
        return rewardService.completeStory(childId, storyId, language);
    }

    // ── Voice diary ─────────────────────────────────────────

    @GetMapping("/{childId}/voice-diary")
    public List<VoiceDiaryEntry> voiceDiary(@PathVariable Long childId) {
        childService.requireActive(childId);
        return voiceDiaryService.list(childId);
    }

    @GetMapping("/{childId}/voice-diary/{clipId}/audio")
    public ResponseEntity<byte[]> voiceClip(@PathVariable Long childId, @PathVariable Long clipId) {
        VoiceDiaryService.Audio audio = voiceDiaryService.audio(childId, clipId);
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_TYPE, audio.mimeType()).body(audio.bytes());
    }

    @DeleteMapping("/{childId}/voice-diary")
    public ResponseEntity<Void> deleteVoiceDiary(@PathVariable Long childId) {
        childService.requireActive(childId);
        voiceDiaryService.deleteAll(childId);
        return ResponseEntity.noContent().build();
    }
}
