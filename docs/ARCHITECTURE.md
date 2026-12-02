# Architecture

LORO is a React single-page app talking to a Spring Boot REST API backed by MySQL (or PostgreSQL in deployment). **ElevenLabs** gives LORO his voice (with word timings for karaoke subtitles), and Gemini TTS is the fallback voice. **Gemini** scores pronunciation from the recording. Instant speech-to-text runs in the browser. Sound effects and music were generated once with ElevenLabs and ship as static files.

## System overview

```mermaid
flowchart LR
    subgraph Browser["Browser (Chrome / Edge best)"]
        UI["React 19 SPA · Vite · Tailwind 4<br/>:5173"]
        SR["Web Speech API<br/>en-US / fil-PH"]
        REC["AudioWorklet recorder<br/>16 kHz WAV"]
        BTTS["speechSynthesis<br/>(fallback voice)"]
    end

    subgraph Server["Spring Boot 4.1 · Java 21 · :8080"]
        C["Controllers /api/v1"]
        S["Services<br/>Progress · Session · Attempt · Dashboard"]
        G["GeminiService<br/>(RestClient)"]
        T["TtsService<br/>provider chain + disk cache"]
        EL["ElevenLabsService<br/>budget + 2-slot queue"]
        R["JPA repositories"]
        SEED["DataSeeder<br/>(startup)"]
    end

    DB[("MySQL / PostgreSQL")]
    EVAL["Gemini 3.1 Flash Lite<br/>pronunciation scoring"]
    ELV["ElevenLabs TTS<br/>voice: Jessica · word timings"]
    VOICE["Gemini 3.8 Flash TTS<br/>voice: Aoede (fallback)"]
    CACHE[("~/.sparkfest/tts-cache")]

    UI --> C
    UI <--> SR
    UI <--> REC
    UI -. "server voice unavailable" .-> BTTS
    C --> S --> R --> DB
    S --> G --> EVAL
    C --> T --> EL --> ELV
    T --> G --> VOICE
    T <--> CACHE
    SEED --> R
```

## Repository layout

```
Sparkfest/
├── backend/                          Spring Boot (Maven wrapper)
│   └── src/main/java/com/sparkfest/backend/
│       ├── controllers/   Child (+ settings, today, quest, stories, report, voice diary) · Exercise · Session · Attempt · TTS
│       ├── services/      ProgressService (word progress, word book, recommendations)
│       │                  SessionService · AttemptService · DashboardService · ReportService
│       │                  RewardService (quests, stars) · StoryService · VoiceDiaryService
│       │                  ExerciseService · ChildService · GeminiService · ElevenLabsService · TtsService
│       ├── models/        Child · Exercise (+ExerciseTranslation) · Session · SessionExercise · Attempt
│       │                  RewardEvent · VoiceClip · Language
│       ├── dtos/          request/response records per feature
│       ├── mappers/       DtoMapper — the one place entities become JSON
│       ├── support/       Scoring — every threshold & formula
│       ├── seed/          DataSeeder — content + legacy migration
│       ├── config/        CORS, Security (open for now)
│       └── exceptions/    GlobalExceptionHandler
│   └── src/main/resources/seed/exercises.json   the word library (EN + TL, syllables)
│   └── src/main/resources/seed/stories.json     read-along stories (EN + TL)
│   └── src/test/          unit tests + H2 end-to-end API test (Gemini mocked)
├── frontend/                         React app — see frontend/README.md
│   ├── src/pages/         Welcome · Profiles · ProfileForm · Home · Topics (island map) · Words · Session
│   │                      Stories · StoryPlayer · Stickers (+ nest) · WordBook · Progress · Settings
│   │                      parents/ ParentCorner · ReportView · PrintPages (report, certificates)
│   ├── src/components/    ui.jsx (design system) · voice.jsx (Caption, TalkingLoro, MicMeter)
│   ├── src/hooks/         useLoro · useSpeechRecognition · useAudioRecorder · useSound · useAsync · useStartSession
│   ├── src/lib/           api · i18n (EN/TL) · sfx · themes · similarity · parentTips · avatars · topics · wav
│   ├── scripts/           voice-pack.mjs (pre-generate LORO's lines) · generate-sfx.mjs (ElevenLabs SFX + music)
│   ├── public/sfx/        sound effects + music loop (ElevenLabs)
│   ├── src/assets/loro/   19 LORO poses + 2 animations (from the original art)
│   └── public/words/      animated word art (WebP)
├── docs/                  ← you are here
└── .github/workflows/ci.yml   backend tests + frontend lint/build
```

## Frontend

**Routing** (React Router):

| Route | Screen | Notes |
|---|---|---|
| `/` | Welcome → or `/home` if a profile is active | |
| `/profiles`, `/profiles/new`, `/profiles/:id/edit` | Who's practising? / profile form | |
| `/home` | Dashboard: streak, stars, tier, Practice for me | bottom nav |
| `/learn`, `/learn/:category` | Island map → Words | bottom nav |
| `/words` | Word book | bottom nav |
| `/progress` | Charts and stats | bottom nav |
| `/settings` | Language, LORO's speed, sounds, music, link to grown-ups | |
| `/stories`, `/stories/:id` | Story list → read-along player | |
| `/stickers`, `/stickers?tab=nest` | Sticker book · LORO's nest (themes) | |
| `/play/scene` | Make-a-scene: drag stickers, LORO says the sentence | scene saved per child in `localStorage` |
| `/play/colour`, `/play/colour/:word` | Colouring book → paint one picture | pictures saved per child in `localStorage` |
| `/art` | Art kit gallery (every drawing, story page and pose) | dev/asset checklist, outside the phone frame |
| `/parents` | Grown-ups corner (math gate): report, voice diary, controls, awards | English only |
| `/print/report`, `/print/certificate`, `/print/colour/:word` | Printable pages, outside the phone frame | |
| `/practice/:sessionId` | The learning session | full screen |

The active profile id lives in `localStorage` (`loro.childId`; `?child=<id>` deep-links set it). `AppContext` loads the profile and exposes `t()`, which translates every child-facing string into the profile's language (the language-separation guardrail).

**Design system** (`index.css` + `components/ui.jsx`): Fredoka and Nunito fonts; a palette taken from LORO (sky blue, mango, sun, coral, leaf, grape on cream); chunky "press-down" `.btn-3d` buttons; `.sticker` cards; `<Loro pose>`; speech bubbles; confetti. On desktop the app renders inside a phone frame, and full-screen on phones.

## Key flows

### Learning session

```mermaid
sequenceDiagram
    actor Child
    participant UI as Session.jsx
    participant V as useLoro
    participant SR as Speech recognition
    participant R as Recorder
    participant API as Spring Boot
    participant G as Gemini

    UI->>API: GET /sessions/{id}
    UI->>V: greeting by name, then level prompt + target (slow)
    Note over UI: subtitle words light up as LORO says them (ElevenLabs timings)<br/>LORO bobs with the loudness of his own voice
    Child->>UI: tap mic
    UI->>R: start (WAV)
    UI->>SR: listen (ends on silence)
    Child-->>SR: "bird is flying"
    UI->>R: stop → 16 kHz WAV
    UI->>API: POST /attempts {level, transcript, audioBase64}
    API->>API: transcriptScore = similarity(transcript, target)
    API->>G: audio + target → {score, heard, feedback, tip}
    API-->>UI: final score, passed, aiFeedback, aiTip
    alt passed
        UI->>V: praise (perfect ≥ 90 gets special lines) + feedback, chime, confetti
    else 1st miss
        UI->>V: feedback, then target again slowly
    else 2nd miss
        UI->>V: "Let's say it in little parts": Ba… na… na! (chips light up), "Now you try!"
    else 3rd miss
        UI->>V: celebrate the effort, "Super effort!" badge, Next is highlighted
    end
    Note over UI: "You / LORO" buttons replay the child's own recording next to LORO's
    Note over UI: Next level → … → next word → PATCH /complete
    API-->>UI: stars, newly mastered words, streak
```

Any tap cancels LORO's current line (a run counter invalidates stale async sequences). Reopening a session resumes at the first level that hasn't been passed. Leaving early cancels the session. Tapping LORO makes him react (giggle, wave). If today's time limit is used up, LORO yawns and suggests a rest, though the child can still do one more word. The summary peels in new stickers and shows the daily quest chest.

Audio is uploaded only when a grown-up allowed AI listening (`aiConsent`) or turned on the voice diary. Otherwise it stays in the browser, used only for "hear yourself".

### Pictures (art kit)
Every word picture goes through `art/WordPicture.jsx`: the user's own image for that level if there is one, else a part-based SVG drawing from `art/catalog.js`, laid out per level by `art/registry.js` (thing → action → sentence scene) and animated by `art/art.css`. The same drawing also renders as a colouring page (regions marked `data-r`). Pictures are never hidden or greyed out: the child must always see what to say. Story pages are laid out by `art/StoryScene.jsx` from each page's `scene`. Details and the replacement guide are in [ASSETS.md](ASSETS.md).

### Stories
`StoryPlayer` reads each page with karaoke highlighting. On a picture page LORO pauses ("Can you say it?"), the child says the word, and a client-side match (`lib/similarity.js`, ≥ 60) lets the story continue. After two misses LORO says it together with the child. Finishing calls `…/stories/{id}/complete`.

### LORO's voice
`useLoro.speak(text)` → in-memory cache → `POST /tts/line` → `TtsService` disk cache → ElevenLabs (budget permitting) → Gemini TTS. If the server fails or returns 503, the browser voice is used for 60 seconds before the server is tried again, using a voice in the child's locale where available (its word-boundary events still drive the subtitles). Playback speed is applied client-side from the child's `speechRate`, so the cache isn't split by speed.

`useLoro` exposes a small external **voice store** (`speaking`, `words`, `index`, plus a live loudness level from a WebAudio analyser). `<Caption>`, `<TalkingLoro>` and the target/hint text subscribe to it, so only they re-render as words light up, not the whole page.

**Voice pack:** `node scripts/voice-pack.mjs` speaks every scripted line once: LORO's lines, every exercise prompt, target, hint and level transition, the stories, and greetings for existing children. All of it is cached on disk. The free ElevenLabs plan covers the whole pack (≈ 6,700 credits); after that, practice costs nothing. `--dry-run` shows the count first.

### Sound
`lib/sfx.js` plays the ElevenLabs-generated effects in `public/sfx/` (chimes, squawk, chest, sticker, fanfare…) and a looping music track on Home, the map, stories and stickers. Music never plays during practice, because it would confuse speech recognition. Both are toggles in Settings.

### Without Chrome
If the browser has no speech recognition but can record audio, the child taps to stop and Gemini scores the recording alone. If AI feedback is turned off, only the transcript score is used.

## Profiles / configuration

| Property | Default | Purpose |
|---|---|---|
| `spring.profiles.active` | `local` | `local` = MySQL settings in `application-local.properties` |
| `gemini.api.key` | `${GEMINI_API_KEY}` | AI Studio key (TTS and evaluation) |
| `gemini.eval.model` | `gemini-3.1-flash-lite` | Chosen for speed (~2–3 s per attempt) |
| `elevenlabs.api.key` | `${ELEVENLABS_API_KEY}` | LORO's main voice (optional) |
| `elevenlabs.voice-id` | `cgSgspJ2msm6clMCkdW9` (Jessica) | Premade voice; custom voices need a paid plan |
| `elevenlabs.model.en` / `.tl` | `eleven_v4_turbo` / `eleven_flash_v2_5` | Both half-price; flash pronounces Tagalog best |
| `elevenlabs.reserve-credits` | `1000` | Below this, new lines use the Gemini voice |
| `elevenlabs.max-concurrency` | `2` | Free-plan concurrency; extra requests queue |
| `gemini.tts.model` / `gemini.tts.voice` | `gemini-3.8-flash-tts` / `Aoede` | Fallback voice |
| `loro.voice-diary.dir` | `~/.sparkfest/voice-diary` | Voice diary recordings |
| `loro.tts.cache-dir` | `~/.sparkfest/tts-cache` | WAV cache |
| `loro.seed.enabled` | `true` | Seeder on startup |
| `loro.cors.allowed-origins` | localhost dev ports | CORS |
| `VITE_API_URL` (frontend) | `http://localhost:8080` | Backend location |
