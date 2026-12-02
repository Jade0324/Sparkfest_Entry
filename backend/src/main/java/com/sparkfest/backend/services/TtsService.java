package com.sparkfest.backend.services;

import com.sparkfest.backend.models.Language;
import com.sparkfest.backend.services.ElevenLabsService.WordTiming;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;

/**
 * LORO's voice, with a disk cache. Providers, in order:
 * <ol>
 *   <li>ElevenLabs (main voice, with word timings) while the monthly budget lasts;</li>
 *   <li>Gemini TTS;</li>
 *   <li>otherwise the request fails and the browser's own voice takes over.</li>
 * </ol>
 * LORO repeats the same lines a lot, so after the voice pack is generated almost every
 * request is a cache hit and costs nothing.
 */
@Slf4j
@Service
public class TtsService {

    public static final int MAX_TEXT_LENGTH = 500;
    private static final long COOLDOWN_MS = 60_000;
    private static final TypeReference<List<WordTiming>> WORDS = new TypeReference<>() {
    };

    private volatile long geminiCooldownUntil = 0;
    private volatile long elevenCooldownUntil = 0;

    private final GeminiService gemini;
    private final ElevenLabsService eleven;
    private final JsonMapper json;
    private final Path cacheDir;
    private final boolean cacheEnabled;

    public TtsService(GeminiService gemini, ElevenLabsService eleven, JsonMapper json,
            @Value("${loro.tts.cache-dir:${user.home}/.sparkfest/tts-cache}") String cacheDir,
            @Value("${loro.tts.cache-enabled:true}") boolean cacheEnabled) {
        this.gemini = gemini;
        this.eleven = eleven;
        this.json = json;
        this.cacheDir = Path.of(cacheDir);
        this.cacheEnabled = cacheEnabled;
    }

    /** A spoken line. {@code words} is empty when the provider gives no timings. */
    public record Line(byte[] audio, String mimeType, List<WordTiming> words, String provider, boolean cached) {
    }

    public Line line(String text, Language lang) {
        String normalized = normalize(text);
        Language language = Language.orDefault(lang);

        // 1. ElevenLabs — cached, or new while the budget lasts
        Path elAudio = cacheDir.resolve(elevenKey(normalized, language) + ".mp3");
        Line cached = readEleven(elAudio);
        if (cached != null) {
            return cached;
        }
        if (System.currentTimeMillis() >= elevenCooldownUntil && eleven.canAfford(normalized, language)) {
            try {
                ElevenLabsService.Clip clip = eleven.synthesize(normalized, language);
                if (cacheEnabled) {
                    write(elAudio, clip.audio());
                    write(sidecar(elAudio), json.writeValueAsBytes(clip.words()));
                }
                return new Line(clip.audio(), clip.mimeType(), clip.words(), "elevenlabs", false);
            } catch (GeminiService.QuotaExceededException e) {
                // Monthly budget gone: stop asking until the budget check says otherwise.
                elevenCooldownUntil = System.currentTimeMillis() + COOLDOWN_MS;
                log.warn("[TTS] {} — using the Gemini voice", e.getMessage());
            } catch (Exception e) {
                // Transient (busy, network): fall back for this line only.
                log.warn("[TTS] ElevenLabs failed for one line ({}), using Gemini", e.getMessage());
            }
        }

        // 2. Gemini
        Path wav = cacheDir.resolve(geminiKey(normalized) + ".wav");
        if (cacheEnabled && Files.isRegularFile(wav)) {
            try {
                return new Line(Files.readAllBytes(wav), "audio/wav", List.of(), "gemini", true);
            } catch (IOException e) {
                log.warn("[TTS] cache read failed {}: {}", wav, e.getMessage());
            }
        }
        if (System.currentTimeMillis() < geminiCooldownUntil) {
            throw new IllegalStateException("Server voices are cooling down after a quota error");
        }
        byte[] audio;
        try {
            audio = gemini.synthesizeSpeech(normalized);
        } catch (GeminiService.QuotaExceededException e) {
            geminiCooldownUntil = System.currentTimeMillis() + COOLDOWN_MS;
            log.warn("[TTS] {} — using browser voice for {}s", e.getMessage(), COOLDOWN_MS / 1000);
            throw e;
        }
        if (cacheEnabled) {
            write(wav, audio);
        }
        return new Line(audio, "audio/wav", List.of(), "gemini", false);
    }

    /** True when some server-side voice is currently expected to work. */
    public boolean isAvailable() {
        long now = System.currentTimeMillis();
        return (eleven.isConfigured() && now >= elevenCooldownUntil)
                || (gemini.isConfigured() && now >= geminiCooldownUntil);
    }

    public String primaryProvider() {
        return eleven.isConfigured() ? "elevenlabs" : gemini.isConfigured() ? "gemini" : "browser";
    }

    public long elevenLabsCreditsRemaining() {
        return eleven.isConfigured() ? eleven.remainingCredits() : -1;
    }

    public long cachedPhrases() {
        try (var files = Files.list(cacheDir)) {
            return files.filter(p -> p.toString().endsWith(".wav") || p.toString().endsWith(".mp3")).count();
        } catch (IOException e) {
            return 0;
        }
    }

    // ── cache plumbing ───────────────────────────────────────

    private Line readEleven(Path audioFile) {
        if (!cacheEnabled || !Files.isRegularFile(audioFile)) {
            return null;
        }
        try {
            List<WordTiming> words = Files.isRegularFile(sidecar(audioFile))
                    ? json.readValue(Files.readAllBytes(sidecar(audioFile)), WORDS)
                    : List.of();
            return new Line(Files.readAllBytes(audioFile), "audio/mpeg", words, "elevenlabs", true);
        } catch (Exception e) {
            log.warn("[TTS] cache read failed {}: {}", audioFile, e.getMessage());
            return null;
        }
    }

    private static Path sidecar(Path audioFile) {
        return audioFile.resolveSibling(audioFile.getFileName().toString().replace(".mp3", ".json"));
    }

    static String normalize(String text) {
        String normalized = text == null ? "" : text.replaceAll("\\s+", " ").trim();
        if (normalized.isEmpty()) {
            throw new IllegalArgumentException("text is required");
        }
        if (normalized.length() > MAX_TEXT_LENGTH) {
            throw new IllegalArgumentException("text must be at most " + MAX_TEXT_LENGTH + " characters");
        }
        return normalized;
    }

    private String elevenKey(String text, Language lang) {
        return sha256("el|" + eleven.voiceId() + "|" + eleven.model(lang) + "|" + lang + "|" + text);
    }

    /** Unchanged from v2 so existing Gemini cache files stay valid. */
    private String geminiKey(String text) {
        return sha256(gemini.ttsModel() + "|" + gemini.ttsVoice() + "|" + text);
    }

    private static String sha256(String s) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private void write(Path file, byte[] bytes) {
        try {
            Files.createDirectories(file.getParent());
            Path tmp = Files.createTempFile(file.getParent(), "tts", ".part");
            Files.write(tmp, bytes);
            Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } catch (IOException e) {
            log.warn("[TTS] cache write failed {}: {}", file, e.getMessage());
        }
    }
}
