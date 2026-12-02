package com.sparkfest.backend.controllers;

import com.sparkfest.backend.dtos.session.SessionDetailResponse;
import com.sparkfest.backend.dtos.session.SessionSummaryResponse;
import com.sparkfest.backend.dtos.session.StartSessionRequest;
import com.sparkfest.backend.services.SessionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionService sessionService;

    /** Start a session. Omit exerciseIds for "Practice for me". */
    @PostMapping
    public ResponseEntity<SessionDetailResponse> startSession(@Valid @RequestBody StartSessionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sessionService.startSession(request));
    }

    @GetMapping("/{sessionId}")
    public SessionDetailResponse getSession(@PathVariable Long sessionId) {
        return sessionService.getSession(sessionId);
    }

    /** Finish: computes score, stars and newly mastered words. */
    @PatchMapping("/{sessionId}/complete")
    public SessionSummaryResponse completeSession(@PathVariable Long sessionId) {
        return sessionService.completeSession(sessionId);
    }

    /** The child left before finishing. */
    @PatchMapping("/{sessionId}/cancel")
    public SessionDetailResponse cancelSession(@PathVariable Long sessionId) {
        return sessionService.cancelSession(sessionId);
    }
}
