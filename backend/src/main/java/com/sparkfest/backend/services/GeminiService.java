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

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.http.HttpClient;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Thin client for the Gemini REST API: pronunciation evaluation (audio in,
 * structured JSON out) and text-to-speech (text in, WAV out).
 */
@Slf4j
@Service
public class GeminiService {

    private final RestClient client;
    private final JsonMapper json;
    private final String apiKey;
    private final String evalModel;
    private final String ttsModel;
    private final String ttsVoice;
    private volatile long evalCooldownUntil = 0;

    public GeminiService(JsonMapper json,
            @Value("${gemini.api.key:}") String apiKey,
            @Value("${gemini.api.base-url:https://generativelanguage.googleapis.com/v1beta}") String baseUrl,
            @Value("${gemini.eval.model:gemini-3.1-flash-lite}") String evalModel,
            @Value("${gemini.tts.model:gemini-3.8-flash-tts}") String ttsModel,
            @Value("${gemini.tts.voice:Aoede}") String ttsVoice,
            @Value("${gemini.timeout-seconds:30}") int timeoutSeconds) {
        this.json = json;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.evalModel = evalModel;
        this.ttsModel = ttsModel;
        this.ttsVoice = ttsVoice;

        HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
        this.client = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isBlank() && !apiKey.startsWith("YOUR_");
    }

    public String ttsModel() {
        return ttsModel;
    }

    public String ttsVoice() {
        return ttsVoice;
    }

    // ═══════════════════════════════════════════════════════
    // Pronunciation evaluation
    // ═══════════════════════════════════════════════════════

    /** Gemini's judgement of one recording. */
    public record SpeechEvaluation(BigDecimal score, String heard, String feedback, String tip) {
    }

    /**
     * Scores how well the child said {@code targetText}. Returns empty when
     * Gemini is not configured or the call fails — callers fall back to the
     * transcript score.
     */
    public Optional<SpeechEvaluation> evaluatePronunciation(byte[] audio, String mimeType,
            String targetText, Language language, String transcript) {
        if (!isConfigured() || audio == null || audio.length == 0
                || System.currentTimeMillis() < evalCooldownUntil) {
            return Optional.empty();
        }
        Language lang = Language.orDefault(language);
        String prompt = evaluationPrompt(targetText, lang, transcript);

        Map<String, Object> schema = Map.of(
                "type", "OBJECT",
                "properties", Map.of(
                        "score", Map.of("type", "INTEGER",
                                "description", "0-100: how closely the child's pronunciation matches the target"),
                        "heard", Map.of("type", "STRING",
                                "description", "What the child actually said, transcribed as heard"),
                        "feedback", Map.of("type", "STRING",
                                "description", "One or two short, warm sentences spoken to the child"),
                        "tip", Map.of("type", "STRING",
                                "description", "One concrete mouth/sound tip, or empty if pronunciation was good")),
                "required", List.of("score", "heard", "feedback", "tip"));

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("role", "user", "parts", List.of(
                        Map.of("text", prompt),
                        Map.of("inlineData", Map.of(
                                "mimeType", mimeType == null || mimeType.isBlank() ? "audio/wav" : mimeType,
                                "data", Base64.getEncoder().encodeToString(audio)))))),
                "generationConfig", Map.of(
                        "temperature", 0.2,
                        "responseMimeType", "application/json",
                        "responseSchema", schema));

        try {
            JsonNode root = post(evalModel, body);
            String text = firstPart(root).path("text").asString("");
            if (text.isBlank()) {
                log.warn("[Gemini eval] empty response: {}", truncate(root.toString()));
                return Optional.empty();
            }
            JsonNode result = json.readTree(text);
            int score = Math.max(0, Math.min(100, result.path("score").asInt(0)));
            return Optional.of(new SpeechEvaluation(
                    BigDecimal.valueOf(score).setScale(2, RoundingMode.HALF_UP),
                    clean(result.path("heard").asString("")),
                    clean(result.path("feedback").asString("")),
                    clean(result.path("tip").asString(""))));
        } catch (QuotaExceededException e) {
            evalCooldownUntil = System.currentTimeMillis() + 60_000;
            log.warn("[Gemini eval] {} — transcript scoring only for 60s", e.getMessage());
            return Optional.empty();
        } catch (Exception e) {
            log.warn("[Gemini eval] failed for target '{}': {}", targetText, e.getMessage());
            return Optional.empty();
        }
    }

    static String evaluationPrompt(String targetText, Language lang, String transcript) {
        String languageName = lang == Language.TL ? "Filipino (Tagalog)" : "English";
        String feedbackLanguage = lang == Language.TL
                ? "Write 'feedback' and 'tip' in simple Tagalog."
                : "Write 'feedback' and 'tip' in simple English.";
        String asr = transcript == null || transcript.isBlank()
                ? ""
                : " The browser's speech recognizer heard: \"" + transcript.replace("\"", "'") + "\".";
        return """
                You are LORO, a gentle, encouraging parrot speech coach for young children \
                (ages 3-8) who have speech delays. The child is practising in %s and was asked \
                to say exactly: "%s".%s

                Listen to the attached recording and judge ONLY how clearly and correctly the \
                child said the target. Score generously for young children: clear and complete \
                = 85-100; understandable with small sound errors = 70-84; partly correct or \
                missing words = 40-69; different words, silence, or noise = 0-39.

                'feedback' is spoken aloud by LORO to the child: at most 2 short sentences, warm \
                and specific, no emojis, no markdown, never discouraging. 'tip' is one tiny, \
                concrete mouth or sound tip (for example which sound to make softer or longer), \
                or an empty string if the score is 85 or more. %s
                """.formatted(languageName, targetText.replace("\"", "'"), asr, feedbackLanguage);
    }

    // ═══════════════════════════════════════════════════════
    // Text-to-speech
    // ═══════════════════════════════════════════════════════

    /** Thrown when Gemini says we're over quota (HTTP 429). */
    public static class QuotaExceededException extends IllegalStateException {
        public QuotaExceededException(String message, Throwable cause) {
            super(message, cause);
        }
    }

    /**
     * Synthesizes {@code text} with LORO's voice. Returns a complete WAV file.
     * Very short inputs (a single word) sometimes come back without audio, so
     * those are retried once with a speaking-style instruction, which the TTS
     * model follows without reading it aloud.
     */
    public byte[] synthesizeSpeech(String text) {
        if (!isConfigured()) {
            throw new IllegalStateException("Gemini API key is not configured");
        }
        JsonNode audio = requestAudio(text.trim());
        if (audio.path("data").asString("").isBlank()) {
            audio = requestAudio("Say clearly and warmly: " + text.trim());
        }
        String data = audio.path("data").asString("");
        if (data.isBlank()) {
            throw new IllegalStateException("Gemini TTS returned no audio for: " + truncate(text));
        }
        byte[] bytes = Base64.getDecoder().decode(data);
        String mime = audio.path("mimeType").asString("").toLowerCase();
        if (mime.contains("wav")) {
            return bytes; // already a complete file
        }
        // Otherwise raw PCM: 16-bit signed little-endian mono, rate given in the mime type
        // (e.g. "audio/L16;codec=pcm;rate=24000").
        return wrapPcmInWav(bytes, sampleRate(mime), 1, 16);
    }

    static int sampleRate(String mimeType) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("rate=(\\d+)").matcher(mimeType);
        return m.find() ? Integer.parseInt(m.group(1)) : 24000;
    }

    /** Returns the {@code inlineData} node ({@code mimeType}, {@code data}) or a missing node. */
    private JsonNode requestAudio(String text) {
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", text)))),
                "generationConfig", Map.of(
                        "responseModalities", List.of("AUDIO"),
                        "speechConfig", Map.of("voiceConfig", Map.of(
                                "prebuiltVoiceConfig", Map.of("voiceName", ttsVoice)))));
        JsonNode root = post(ttsModel, body);
        return firstPart(root).path("inlineData");
    }

    // ═══════════════════════════════════════════════════════
    // Plumbing
    // ═══════════════════════════════════════════════════════

    private JsonNode post(String model, Map<String, Object> body) {
        try {
            String response = client.post()
                    .uri("/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(json.writeValueAsString(body))
                    .retrieve()
                    .body(String.class);
            return json.readTree(response == null ? "{}" : response);
        } catch (RestClientResponseException e) {
            String detail = errorMessage(e.getResponseBodyAsString());
            if (e.getStatusCode().value() == 429) {
                throw new QuotaExceededException("Gemini " + model + " quota exceeded: " + detail, e);
            }
            throw new IllegalStateException("Gemini " + model + " HTTP " + e.getStatusCode().value()
                    + ": " + detail, e);
        }
    }

    private String errorMessage(String body) {
        try {
            String msg = json.readTree(body).path("error").path("message").asString("");
            return msg.isBlank() ? truncate(body) : msg.replace("\n", " ");
        } catch (Exception ignored) {
            return truncate(body);
        }
    }

    private static JsonNode firstPart(JsonNode root) {
        return root.path("candidates").path(0).path("content").path("parts").path(0);
    }

    private static String clean(String s) {
        return s == null ? null : s.replaceAll("[*_#`]", "").trim();
    }

    private static String truncate(String s) {
        return s == null ? "" : s.substring(0, Math.min(300, s.length()));
    }

    /** Builds a minimal WAV (RIFF) file around raw PCM samples. */
    static byte[] wrapPcmInWav(byte[] pcm, int sampleRate, int channels, int bitDepth) {
        int byteRate = sampleRate * channels * bitDepth / 8;
        int blockAlign = channels * bitDepth / 8;
        ByteBuffer buf = ByteBuffer.allocate(44 + pcm.length).order(ByteOrder.LITTLE_ENDIAN);
        buf.put(new byte[] { 'R', 'I', 'F', 'F' });
        buf.putInt(36 + pcm.length);
        buf.put(new byte[] { 'W', 'A', 'V', 'E' });
        buf.put(new byte[] { 'f', 'm', 't', ' ' });
        buf.putInt(16);
        buf.putShort((short) 1);
        buf.putShort((short) channels);
        buf.putInt(sampleRate);
        buf.putInt(byteRate);
        buf.putShort((short) blockAlign);
        buf.putShort((short) bitDepth);
        buf.put(new byte[] { 'd', 'a', 't', 'a' });
        buf.putInt(pcm.length);
        buf.put(pcm);
        return buf.array();
    }
}
