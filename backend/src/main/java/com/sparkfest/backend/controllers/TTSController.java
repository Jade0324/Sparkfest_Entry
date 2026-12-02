package com.sparkfest.backend.controllers;

import com.sparkfest.backend.models.Language;
import com.sparkfest.backend.services.ElevenLabsService.WordTiming;
import com.sparkfest.backend.services.TtsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Base64;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/tts")
@RequiredArgsConstructor
public class TTSController {

    private final TtsService ttsService;

    /**
     * POST /api/v1/tts/line { "text": "Can you say… bird?", "lang": "EN" }
     * → { audioBase64, mimeType, words: [{ text, start, end }], provider, cached }.
     * Word timings drive LORO's karaoke subtitles. Playback speed is applied
     * client-side, so it doesn't fragment the cache.
     */
    @PostMapping("/line")
    public ResponseEntity<LineResponse> line(@RequestBody TTSSpeakRequest request) {
        try {
            TtsService.Line line = ttsService.line(request.text(), request.lang());
            return ResponseEntity.ok(new LineResponse(Base64.getEncoder().encodeToString(line.audio()),
                    line.mimeType(), line.words(), line.provider(), line.cached()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.warn("[TTS] synthesis failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
        }
    }

    /** POST /api/v1/tts/speak → raw audio (kept for simple clients). */
    @PostMapping("/speak")
    public ResponseEntity<byte[]> speak(@RequestBody TTSSpeakRequest request) {
        try {
            TtsService.Line line = ttsService.line(request.text(), request.lang());
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_TYPE, line.mimeType())
                    .header("X-TTS-Cache", line.cached() ? "HIT" : "MISS")
                    .header("X-TTS-Provider", line.provider())
                    .body(line.audio());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.warn("[TTS] synthesis failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
        }
    }

    /** GET /api/v1/tts/status → which voice LORO is using and whether it is available. */
    @GetMapping("/status")
    public TtsStatus status() {
        return new TtsStatus(ttsService.isAvailable(), ttsService.primaryProvider(), ttsService.cachedPhrases(),
                ttsService.elevenLabsCreditsRemaining());
    }

    public record TTSSpeakRequest(String text, Language lang) {
    }

    public record LineResponse(String audioBase64, String mimeType, List<WordTiming> words, String provider,
            boolean cached) {
    }

    public record TtsStatus(boolean available, String provider, long cachedPhrases, long creditsRemaining) {
    }
}
