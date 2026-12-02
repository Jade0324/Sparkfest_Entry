package com.sparkfest.backend.services;

import com.sparkfest.backend.models.Language;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

/**
 * LORO's main voice: ElevenLabs text-to-speech with per-character timestamps,
 * which the app turns into word-by-word "karaoke" subtitles and story highlighting.
 *
 * <p>The free plan has a small monthly character budget, so every line is cached on
 * disk by {@link TtsService} and this service keeps a {@code reserve} of credits
 * untouched: once the budget gets low, LORO falls back to the Gemini voice.
 */
@Slf4j
@Service
public class ElevenLabsService {

    private static final long BUDGET_REFRESH_MS = 10 * 60_000;

    private final RestClient client;
    private final JsonMapper json;
    private final String apiKey;
    private final String voiceId;
    private final String modelEn;
    private final String modelTl;
    private final long reserveCredits;
    private final boolean enabled;

    /** The free plan allows 2 requests at once; extra ones wait here instead of failing. */
    private final Semaphore slots;

    private volatile long remainingCredits = -1; // unknown until first check
    private volatile long budgetCheckedAt = 0;

    public ElevenLabsService(JsonMapper json,
            @Value("${elevenlabs.api.key:}") String apiKey,
            @Value("${elevenlabs.enabled:true}") boolean enabled,
            @Value("${elevenlabs.voice-id:cgSgspJ2msm6clMCkdW9}") String voiceId,
            @Value("${elevenlabs.model.en:eleven_v4_turbo}") String modelEn,
            @Value("${elevenlabs.model.tl:eleven_flash_v2_5}") String modelTl,
            @Value("${elevenlabs.reserve-credits:1000}") long reserveCredits,
            @Value("${elevenlabs.timeout-seconds:30}") int timeoutSeconds,
            @Value("${elevenlabs.max-concurrency:2}") int maxConcurrency) {
        this.slots = new Semaphore(Math.max(1, maxConcurrency), true);
        this.json = json;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.enabled = enabled;
        this.voiceId = voiceId;
        this.modelEn = modelEn;
        this.modelTl = modelTl;
        this.reserveCredits = reserveCredits;

        HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        this.client = RestClient.builder()
                .baseUrl("https://api.elevenlabs.io")
                .requestFactory(factory)
                .build();
    }

    /** One spoken word and when it is said, in seconds from the start of the clip. */
    public record WordTiming(String text, double start, double end) {
    }

    public record Clip(byte[] audio, String mimeType, List<WordTiming> words) {
    }

    public boolean isConfigured() {
        return enabled && !apiKey.isBlank() && !apiKey.startsWith("YOUR_");
    }

    public String voiceId() {
        return voiceId;
    }

    public String model(Language lang) {
        return Language.orDefault(lang) == Language.TL ? modelTl : modelEn;
    }

    /** Remaining monthly credits, or -1 if unknown. */
    public long remainingCredits() {
        refreshBudgetIfStale();
        return remainingCredits;
    }

    /** Whether a line of this length fits the budget while keeping the reserve. */
    public boolean canAfford(String text, Language lang) {
        if (!isConfigured()) {
            return false;
        }
        refreshBudgetIfStale();
        return remainingCredits < 0 || remainingCredits - cost(text, lang) >= reserveCredits;
    }

    public Clip synthesize(String text, Language lang) {
        if (!isConfigured()) {
            throw new IllegalStateException("ElevenLabs is not configured");
        }
        Language language = Language.orDefault(lang);
        Map<String, Object> body = Map.of(
                "text", text,
                "model_id", model(language),
                "language_code", language == Language.TL ? "fil" : "en",
                "voice_settings", Map.of("stability", 0.45, "similarity_boost", 0.8, "style", 0.35,
                        "use_speaker_boost", true));
        JsonNode root = post(json.writeValueAsString(body));
        String audio = root.path("audio_base64").asString("");
        if (audio.isBlank()) {
            throw new IllegalStateException("ElevenLabs returned no audio");
        }
        if (remainingCredits > 0) {
            remainingCredits = Math.max(0, remainingCredits - cost(text, language));
        }
        JsonNode alignment = root.path("normalized_alignment").isMissingNode()
                || root.path("normalized_alignment").isNull() ? root.path("alignment") : root.path("normalized_alignment");
        return new Clip(Base64.getDecoder().decode(audio), "audio/mpeg", toWords(alignment));
    }

    /**
     * One synthesis request: waits for a free slot, and retries briefly when ElevenLabs is
     * busy (429 "too many concurrent requests" / "system busy"). Only a real quota error
     * marks the budget as spent.
     */
    private JsonNode post(String body) {
        for (int attempt = 1; ; attempt++) {
            boolean acquired = false;
            try {
                acquired = slots.tryAcquire(20, TimeUnit.SECONDS);
                if (!acquired) {
                    throw new IllegalStateException("ElevenLabs is busy (no free request slot)");
                }
                String response = client.post()
                        .uri("/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_64", voiceId)
                        .header("xi-api-key", apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);
                return json.readTree(response == null ? "{}" : response);
            } catch (RestClientResponseException e) {
                String detail = e.getResponseBodyAsString();
                int status = e.getStatusCode().value();
                if (detail.contains("quota_exceeded")) {
                    remainingCredits = 0;
                    throw new GeminiService.QuotaExceededException("ElevenLabs monthly quota exceeded", e);
                }
                boolean busy = status == 429 || status == 503 || detail.contains("concurrent") || detail.contains("busy");
                if (busy && attempt < 3) {
                    sleep(600L * attempt);
                    continue;
                }
                throw new IllegalStateException("ElevenLabs HTTP " + status + ": " + truncate(detail), e);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException("Interrupted while waiting for ElevenLabs", e);
            } finally {
                if (acquired) {
                    slots.release();
                }
            }
        }
    }

    private static void sleep(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    /** Groups ElevenLabs' per-character timings into words. */
    static List<WordTiming> toWords(JsonNode alignment) {
        JsonNode chars = alignment.path("characters");
        JsonNode starts = alignment.path("character_start_times_seconds");
        JsonNode ends = alignment.path("character_end_times_seconds");
        List<WordTiming> words = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        double start = 0;
        double end = 0;
        for (int i = 0; i < chars.size(); i++) {
            String c = chars.path(i).asString("");
            if (c.isBlank()) {
                if (!current.isEmpty()) {
                    words.add(new WordTiming(current.toString(), start, end));
                    current.setLength(0);
                }
                continue;
            }
            if (current.isEmpty()) {
                start = starts.path(i).asDouble(0);
            }
            current.append(c);
            end = ends.path(i).asDouble(start);
        }
        if (!current.isEmpty()) {
            words.add(new WordTiming(current.toString(), start, end));
        }
        return words;
    }

    private long cost(String text, Language lang) {
        // Flash / Turbo / v4-turbo models bill half a credit per character.
        String model = model(lang);
        boolean half = model.contains("flash") || model.contains("turbo") || model.contains("conversational");
        return half ? (text.length() + 1) / 2 : text.length();
    }

    private void refreshBudgetIfStale() {
        if (!isConfigured() || System.currentTimeMillis() - budgetCheckedAt < BUDGET_REFRESH_MS) {
            return;
        }
        budgetCheckedAt = System.currentTimeMillis();
        try {
            String response = client.get().uri("/v1/user/subscription")
                    .header("xi-api-key", apiKey).retrieve().body(String.class);
            JsonNode sub = json.readTree(response == null ? "{}" : response);
            long limit = sub.path("character_limit").asLong(-1);
            long used = sub.path("character_count").asLong(0);
            remainingCredits = limit < 0 ? -1 : Math.max(0, limit - used);
        } catch (Exception e) {
            log.warn("[ElevenLabs] budget check failed: {}", e.getMessage());
        }
    }

    private static String truncate(String s) {
        return s == null ? "" : s.length() > 300 ? s.substring(0, 300) + "…" : s;
    }
}
