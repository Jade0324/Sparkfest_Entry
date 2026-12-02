package com.sparkfest.backend.services;

import com.sparkfest.backend.dtos.child.ChildRequest;
import com.sparkfest.backend.dtos.child.ChildResponse;
import com.sparkfest.backend.dtos.child.ChildSettingsRequest;
import com.sparkfest.backend.exceptions.ResourceNotFoundException;
import com.sparkfest.backend.mappers.DtoMapper;
import com.sparkfest.backend.models.Child;
import com.sparkfest.backend.models.Language;
import com.sparkfest.backend.repositories.ChildRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Child profiles ("Who's practicing?"). No credentials — security comes later. */
@Service
@RequiredArgsConstructor
public class ChildService {

    private final ChildRepository childRepository;
    private final DtoMapper mapper;

    @Transactional(readOnly = true)
    public List<ChildResponse> list() {
        return childRepository.findByIsActiveTrueOrderByIdAsc().stream().map(mapper::toChild).toList();
    }

    @Transactional(readOnly = true)
    public ChildResponse get(Long id) {
        return mapper.toChild(requireActive(id));
    }

    @Transactional
    public ChildResponse create(ChildRequest req) {
        Child child = Child.builder()
                .fullName(req.name().trim())
                .age(req.age())
                .avatar(req.avatar())
                .language(req.language() == null ? Language.EN : req.language())
                .speechRate(req.speechRate() == null ? 0.85 : req.speechRate())
                .build();
        return mapper.toChild(childRepository.save(child));
    }

    @Transactional
    public ChildResponse update(Long id, ChildRequest req) {
        Child child = requireActive(id);
        child.setFullName(req.name().trim());
        child.setAge(req.age());
        child.setAvatar(req.avatar());
        if (req.language() != null) {
            child.setLanguage(req.language());
        }
        if (req.speechRate() != null) {
            child.setSpeechRate(req.speechRate());
        }
        return mapper.toChild(child);
    }

    /** Partial update from the parent corner / nest: only non-null fields change. */
    @Transactional
    public ChildResponse updateSettings(Long id, ChildSettingsRequest req) {
        Child child = requireActive(id);
        if (req.language() != null) {
            child.setLanguage(req.language());
        }
        if (req.speechRate() != null) {
            child.setSpeechRate(req.speechRate());
        }
        if (req.dailyGoalWords() != null) {
            child.setDailyGoalWords(req.dailyGoalWords());
        }
        if (req.dailyLimitMinutes() != null) {
            child.setDailyLimitMinutes(req.dailyLimitMinutes());
        }
        if (req.voiceDiary() != null) {
            child.setVoiceDiary(req.voiceDiary());
        }
        if (req.aiConsent() != null) {
            child.setAiConsent(req.aiConsent());
        }
        if (req.theme() != null) {
            child.setTheme(req.theme());
        }
        return mapper.toChild(child);
    }

    /** Soft delete: the profile disappears but its history is kept. */
    @Transactional
    public void deactivate(Long id) {
        requireActive(id).setIsActive(false);
    }

    @Transactional(readOnly = true)
    public Child requireActive(Long id) {
        return childRepository.findByIdAndIsActiveTrue(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Child", id));
    }
}
