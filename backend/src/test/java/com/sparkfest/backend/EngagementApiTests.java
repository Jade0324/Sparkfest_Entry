package com.sparkfest.backend;

import com.sparkfest.backend.models.Language;
import com.sparkfest.backend.services.GeminiService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.util.Base64;
import java.util.Optional;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Parent controls, rewards, stories, the weekly report and the voice diary (H2, Gemini mocked). */
@SpringBootTest(properties = "spring.profiles.active=test")
@AutoConfigureMockMvc
class EngagementApiTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    JsonMapper json;

    @MockitoBean
    GeminiService gemini;

    private static final String FAKE_WAV = Base64.getEncoder().encodeToString("RIFF....WAVEfmt fake".getBytes());

    @BeforeEach
    void geminiScores() {
        when(gemini.evaluatePronunciation(any(), any(), anyString(), any(), any()))
                .thenReturn(Optional.of(new GeminiService.SpeechEvaluation(
                        new BigDecimal("95.00"), "dog", "Wonderful!", "")));
    }

    private JsonNode body(MvcResult r) throws Exception {
        return json.readTree(r.getResponse().getContentAsString());
    }

    private long createChild(String name, Language lang) throws Exception {
        MvcResult r = mvc.perform(post("/api/v1/children").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"" + name + "\",\"age\":5,\"language\":\"" + lang + "\"}"))
                .andExpect(status().isCreated()).andReturn();
        return body(r).path("id").asLong();
    }

    /** Practises the first exercise of a smart session at every level with audio; returns the session id. */
    private long practiseOneWord(long childId) throws Exception {
        MvcResult s = mvc.perform(post("/api/v1/sessions").contentType(MediaType.APPLICATION_JSON)
                .content("{\"childId\":" + childId + ",\"count\":1}"))
                .andExpect(status().isCreated()).andReturn();
        JsonNode session = body(s);
        long sessionId = session.path("id").asLong();
        long exerciseId = session.path("exercises").path(0).path("exercise").path("id").asLong();
        for (int level = 1; level <= 3; level++) {
            mvc.perform(post("/api/v1/sessions/" + sessionId + "/attempts").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"exerciseId\":" + exerciseId + ",\"level\":" + level
                            + ",\"audioBase64\":\"" + FAKE_WAV + "\",\"audioMimeType\":\"audio/wav\",\"evaluate\":true}"))
                    .andExpect(status().isCreated());
        }
        mvc.perform(patch("/api/v1/sessions/" + sessionId + "/complete")).andExpect(status().isOk());
        return sessionId;
    }

    @Test
    void parentSettingsArePartialAndValidated() throws Exception {
        long id = createChild("Lia", Language.EN);
        mvc.perform(get("/api/v1/children/" + id))
                .andExpect(jsonPath("$.dailyGoalWords").value(5))
                .andExpect(jsonPath("$.voiceDiary").value(false))
                .andExpect(jsonPath("$.aiConsent").value(nullValue()))
                .andExpect(jsonPath("$.theme").value("meadow"));

        mvc.perform(patch("/api/v1/children/" + id + "/settings").contentType(MediaType.APPLICATION_JSON)
                .content("{\"dailyGoalWords\":8,\"dailyLimitMinutes\":15,\"aiConsent\":true,\"theme\":\"beach\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dailyGoalWords").value(8))
                .andExpect(jsonPath("$.dailyLimitMinutes").value(15))
                .andExpect(jsonPath("$.aiConsent").value(true))
                .andExpect(jsonPath("$.theme").value("beach"))
                .andExpect(jsonPath("$.name").value("Lia"));

        mvc.perform(patch("/api/v1/children/" + id + "/settings").contentType(MediaType.APPLICATION_JSON)
                .content("{\"dailyGoalWords\":99}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void todayQuestAndStars() throws Exception {
        long id = createChild("Ben", Language.EN);
        mvc.perform(get("/api/v1/children/" + id + "/today"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.wordsPracticed").value(0))
                .andExpect(jsonPath("$.quest.kind", in(java.util.List.of("WORDS", "PERFECT", "NEW_WORD", "SENTENCES", "STORY"))))
                .andExpect(jsonPath("$.quest.complete").value(false));

        // Claiming an unfinished quest is a conflict
        mvc.perform(post("/api/v1/children/" + id + "/quest/claim")).andExpect(status().isConflict());

        practiseOneWord(id);
        mvc.perform(get("/api/v1/children/" + id + "/today"))
                .andExpect(jsonPath("$.wordsPracticed").value(1))
                .andExpect(jsonPath("$.minutes", greaterThanOrEqualTo(1)));
        mvc.perform(get("/api/v1/children/" + id + "/dashboard"))
                .andExpect(jsonPath("$.totalStars").value(3))
                .andExpect(jsonPath("$.today.goalWords").value(5));
    }

    @Test
    void storiesResolveWordsAndRewardOnce() throws Exception {
        long id = createChild("Mila", Language.TL);
        mvc.perform(get("/api/v1/children/" + id + "/stories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].language").value("TL"))
                .andExpect(jsonPath("$[0].pages[1].word").value("Aso"))
                .andExpect(jsonPath("$[0].pages[1].exerciseId").isNumber())
                .andExpect(jsonPath("$[0].pages[1].before", org.hamcrest.Matchers.startsWith("Aw aw!")))
                // picture-book layout and the English word (picks the drawing) are passed through
                .andExpect(jsonPath("$[0].pages[1].targetWord").value("Dog"))
                .andExpect(jsonPath("$[0].pages[1].scene.bg").value("meadow"))
                .andExpect(jsonPath("$[0].pages[1].scene.word.w").value(36))
                .andExpect(jsonPath("$[0].pages[0].scene.loro.pose").value("fly"));

        mvc.perform(post("/api/v1/children/" + id + "/stories/animal-friends/complete"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.starsEarned").value(2))
                .andExpect(jsonPath("$.firstTime").value(true));
        mvc.perform(post("/api/v1/children/" + id + "/stories/animal-friends/complete"))
                .andExpect(jsonPath("$.starsEarned").value(0))
                .andExpect(jsonPath("$.totalStars").value(2));
        mvc.perform(get("/api/v1/children/" + id + "/stories/animal-friends"))
                .andExpect(jsonPath("$.completed").value(true));
        mvc.perform(post("/api/v1/children/" + id + "/stories/nope/complete")).andExpect(status().isNotFound());
    }

    @Test
    void reportAndVoiceDiary() throws Exception {
        long id = createChild("Noel", Language.EN);
        mvc.perform(patch("/api/v1/children/" + id + "/settings").contentType(MediaType.APPLICATION_JSON)
                .content("{\"voiceDiary\":true}")).andExpect(status().isOk());

        practiseOneWord(id);

        mvc.perform(get("/api/v1/children/" + id + "/report"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.days", hasSize(7)))
                .andExpect(jsonPath("$.attempts").value(3))
                .andExpect(jsonPath("$.wordsMastered").value(1))
                .andExpect(jsonPath("$.newlyMastered", hasSize(1)))
                .andExpect(jsonPath("$.sounds[0].phoneme", org.hamcrest.Matchers.startsWith("/")))
                .andExpect(jsonPath("$.strongest", hasSize(1)));

        MvcResult diary = mvc.perform(get("/api/v1/children/" + id + "/voice-diary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].first.id").isNumber())
                .andReturn();
        long clipId = body(diary).path(0).path("first").path("id").asLong();
        mvc.perform(get("/api/v1/children/" + id + "/voice-diary/" + clipId + "/audio"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "audio/wav"));

        mvc.perform(delete("/api/v1/children/" + id + "/voice-diary")).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/children/" + id + "/voice-diary")).andExpect(jsonPath("$", hasSize(0)));
    }
}
