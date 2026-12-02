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
import java.util.Optional;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * End-to-end API flow on an in-memory H2 database with Gemini mocked:
 * profile → topics → session → attempts (transcript + AI) → complete → dashboard / word book.
 */
@SpringBootTest(properties = "spring.profiles.active=test")
@AutoConfigureMockMvc
class BackendApplicationTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    JsonMapper json;

    @MockitoBean
    GeminiService gemini;

    @BeforeEach
    void geminiReturnsAGoodScore() {
        when(gemini.evaluatePronunciation(any(), any(), anyString(), any(), any()))
                .thenReturn(Optional.of(new GeminiService.SpeechEvaluation(
                        new BigDecimal("92.00"), "bird", "Great job saying bird!", "")));
    }

    private JsonNode body(MvcResult r) throws Exception {
        return json.readTree(r.getResponse().getContentAsString());
    }

    private long createChild(String name, Language lang) throws Exception {
        MvcResult r = mvc.perform(post("/api/v1/children").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"" + name + "\",\"age\":6,\"avatar\":\"fox\",\"language\":\"" + lang + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value(name))
                .andReturn();
        return body(r).path("id").asLong();
    }

    @Test
    void seededLibraryIsAvailableInBothLanguages() throws Exception {
        mvc.perform(get("/api/v1/exercises/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].category", containsInAnyOrder("Animals", "Fruits", "Things")));

        mvc.perform(get("/api/v1/exercises").param("category", "Animals").param("lang", "TL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(7)))
                .andExpect(jsonPath("$.content[*].word", hasItem("Ibon")))
                .andExpect(jsonPath("$.content[0].levels", hasSize(3)));
    }

    @Test
    void fullPracticeFlow() throws Exception {
        long childId = createChild("Ana", Language.EN);

        // "Practice for me": no exercise ids → LORO picks 2 words
        MvcResult started = mvc.perform(post("/api/v1/sessions").contentType(MediaType.APPLICATION_JSON)
                .content("{\"childId\":" + childId + ",\"count\":2}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.mode").value("SMART"))
                .andExpect(jsonPath("$.exercises", hasSize(2)))
                .andReturn();
        JsonNode session = body(started);
        long sessionId = session.path("id").asLong();
        JsonNode first = session.path("exercises").path(0).path("exercise");
        long exerciseId = first.path("id").asLong();

        // Pass all three levels of the first word using transcripts only
        for (int level = 1; level <= 3; level++) {
            String text = first.path("levels").path(level - 1).path("text").asString();
            mvc.perform(post("/api/v1/sessions/" + sessionId + "/attempts").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"exerciseId\":" + exerciseId + ",\"level\":" + level
                            + ",\"transcript\":\"" + text + "\",\"evaluate\":false}"))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.level").value(level))
                    .andExpect(jsonPath("$.passed").value(true))
                    .andExpect(jsonPath("$.evaluated").value(false));
        }

        // An attempt with audio uses Gemini's score and feedback
        mvc.perform(post("/api/v1/sessions/" + sessionId + "/attempts").contentType(MediaType.APPLICATION_JSON)
                .content("{\"exerciseId\":" + exerciseId + ",\"level\":1,\"transcript\":\"word\","
                        + "\"audioBase64\":\"UklGRg==\",\"audioMimeType\":\"audio/wav\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.evaluated").value(true))
                .andExpect(jsonPath("$.accuracyScore").value(92.0))
                .andExpect(jsonPath("$.aiFeedback").value("Great job saying bird!"));

        // Complete → stars and newly mastered word
        mvc.perform(patch("/api/v1/sessions/" + sessionId + "/complete"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.stars").value(greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.newlyMastered", hasSize(1)))
                .andExpect(jsonPath("$.currentStreak").value(1));

        mvc.perform(patch("/api/v1/sessions/" + sessionId + "/complete"))
                .andExpect(status().isConflict());

        mvc.perform(get("/api/v1/children/" + childId + "/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.child.name").value("Ana"))
                .andExpect(jsonPath("$.wordsMastered").value(1))
                .andExpect(jsonPath("$.currentStreak").value(1))
                .andExpect(jsonPath("$.practicedToday").value(true))
                .andExpect(jsonPath("$.weeklyActivity", hasSize(7)))
                .andExpect(jsonPath("$.recentSessions[0].stars").value(greaterThanOrEqualTo(2)));

        mvc.perform(get("/api/v1/children/" + childId + "/dictionary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.masteredWords").value(1))
                .andExpect(jsonPath("$.entries[?(@.exerciseId == " + exerciseId + ")].status").value(hasItem("MASTERED")));

        // The mastered word is no longer the first recommendation
        mvc.perform(get("/api/v1/children/" + childId + "/recommendations").param("count", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(not((int) exerciseId)));
    }

    @Test
    void startingANewSessionCancelsTheOpenOne() throws Exception {
        long childId = createChild("Ben", Language.TL);
        String req = "{\"childId\":" + childId + ",\"exerciseIds\":[1]}";
        long firstId = body(mvc.perform(post("/api/v1/sessions").contentType(MediaType.APPLICATION_JSON).content(req))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.language").value("TL"))
                .andReturn()).path("id").asLong();

        mvc.perform(post("/api/v1/sessions").contentType(MediaType.APPLICATION_JSON).content(req))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/v1/sessions/" + firstId))
                .andExpect(jsonPath("$.status").value("CANCELLED"));
    }

    @Test
    void errorsAreMappedToProperStatuses() throws Exception {
        mvc.perform(get("/api/v1/exercises/99999")).andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/children/99999/dashboard")).andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/nope")).andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/sessions").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("childId")));
        mvc.perform(post("/api/v1/sessions").contentType(MediaType.APPLICATION_JSON)
                .content("{\"childId\":99999}"))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/children").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/sessions/99999/attempts").contentType(MediaType.APPLICATION_JSON)
                .content("{\"exerciseId\":1,\"transcript\":\"x\"}"))
                .andExpect(status().isNotFound());
    }
}
