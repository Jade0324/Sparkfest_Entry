# REST API Reference

Base URL (local): `http://localhost:8080`. JSON in and out unless noted. **No authentication yet**: every endpoint is open, which is acceptable for local development only (see [REVIEW.md](REVIEW.md)). CORS origins come from `loro.cors.allowed-origins`.

Timestamps are ISO-8601 local date-times. `Language` is `EN` or `TL` (Tagalog).

## Endpoint summary

| Method | Path | Purpose | Used by |
|---|---|---|---|
| GET | `/api/v1/children` | List active child profiles | Profiles |
| POST | `/api/v1/children` | Create a profile | ProfileForm |
| GET | `/api/v1/children/{id}` | One profile | AppContext |
| PUT | `/api/v1/children/{id}` | Update a profile (name, age, avatar, language, speech rate) | ProfileForm, Settings |
| DELETE | `/api/v1/children/{id}` | Soft-delete a profile (history kept) | ProfileForm |
| GET | `/api/v1/children/{id}/dashboard` | Home and Progress data | Home, Progress |
| GET | `/api/v1/children/{id}/dictionary?lang=` | Word book (every word with per-level progress) | WordBook, Topics, Words |
| GET | `/api/v1/children/{id}/recommendations?count=&category=&lang=` | What "Practice for me" would pick | — (preview / debugging) |
| PATCH | `/api/v1/children/{id}/settings` | Partial update: language, speech rate, daily goal/limit, voice diary, AI consent, nest theme | Grown-ups corner, Settings, Nest |
| GET | `/api/v1/children/{id}/today` | Today's words vs goal, minutes vs limit, daily quest | Session (limit) |
| POST | `/api/v1/children/{id}/quest/claim` | Open today's quest chest (+3 stars) | Home, Summary |
| GET | `/api/v1/children/{id}/stories?lang=` | Read-along stories with word slots resolved | Map, Story time |
| GET | `/api/v1/children/{id}/stories/{storyId}?lang=` | One story | Story player |
| POST | `/api/v1/children/{id}/stories/{storyId}/complete?lang=` | Story finished (+2 stars the first time) | Story player |
| GET | `/api/v1/children/{id}/report?days=7` | Weekly parent report | Grown-ups corner |
| GET | `/api/v1/children/{id}/voice-diary` | First/best recordings per word and level | Grown-ups corner |
| GET | `/api/v1/children/{id}/voice-diary/{clipId}/audio` | Play one recording | Grown-ups corner |
| DELETE | `/api/v1/children/{id}/voice-diary` | Delete every recording | Grown-ups corner |
| GET | `/api/v1/exercises/categories` | Topics with word counts | Topics |
| GET | `/api/v1/exercises?category=&difficulty=&lang=&page=&size=` | Active exercises, localised | Words |
| GET | `/api/v1/exercises/{id}?lang=` | One exercise | — |
| POST | `/api/v1/exercises` | Add an exercise (optional Tagalog levels) | admin / seeding |
| POST | `/api/v1/sessions` | Start a session (manual or SMART) | Home, Words, WordBook |
| GET | `/api/v1/sessions/{id}` | Session with exercises and attempts | Session |
| PATCH | `/api/v1/sessions/{id}/complete` | Finish: score, stars, newly mastered words | Session |
| PATCH | `/api/v1/sessions/{id}/cancel` | Child left early | Session |
| GET | `/api/v1/sessions/{id}/attempts` | Attempts in a session | — |
| POST | `/api/v1/sessions/{id}/attempts` | Submit a spoken try (transcript and/or audio) | Session |
| POST | `/api/v1/tts/line` | LORO's voice + word timings (JSON) | `useLoro` |
| POST | `/api/v1/tts/speak` | LORO's voice → raw audio | — (simple clients) |
| GET | `/api/v1/tts/status` | Which voice is active, credits left | Settings |
| GET | `/actuator/health` | Health check | — |

## Errors

Every error has the same shape:

```json
{ "timestamp": "2026-12-01T15:20:00", "status": 404, "error": "Not Found", "message": "Session with id 99 not found" }
```

| Status | When |
|---|---|
| 400 | Validation failed, malformed JSON, wrong parameter type, or an exercise isn't in the session |
| 404 | Unknown child / session / exercise, or an unknown endpoint |
| 405 | Wrong HTTP method |
| 409 | Session already completed or cancelled; no exercises available for a SMART session; claiming an unfinished quest |
| 500 | Unexpected error (logged server-side) |

---

## Children

### `POST /api/v1/children` · `PUT /api/v1/children/{id}`
```json
{ "name": "Mika", "age": 5, "avatar": "fox", "language": "TL", "speechRate": 0.85 }
```
`name` is required (≤ 60 chars). `age` must be 2–12. `speechRate` must be 0.5–1.5. `avatar` is a frontend key (`parrot`, `fox`, `panda`, `lion`, `frog`, `bunny`, `cat`, `unicorn`, `tiger`, `koala`, `octopus`, `chick`).

Response (`ChildResponse`):
```json
{ "id": 1, "name": "Juan", "age": 7, "avatar": "parrot", "language": "EN",
  "speechLocale": "en-US", "speechRate": 0.85, "createdAt": "…" }
```

### `GET /api/v1/children/{id}/dashboard`
```json
{
  "child": { "…": "ChildResponse" },
  "totalSessions": 7, "completedSessions": 6,
  "totalAttempts": 40, "passedAttempts": 30,
  "overallAccuracy": 81.88, "passRate": 75.0,
  "totalStars": 18, "currentStreak": 1, "bestStreak": 1, "practicedToday": true,
  "tier": { "level": 2, "name": "Fledgling", "nextName": "Flyer", "nextUnlockAt": 8, "masteredWords": 4, "progressPct": 20 },
  "wordsPracticed": 5, "wordsMastered": 4, "totalWords": 17,
  "weeklyActivity": [ { "date": "2026-11-25", "dayLabel": "Wed", "attempts": 0, "passed": 0 } ],
  "accuracyTrend":  [ { "sessionId": 12, "date": "2026-07-02", "score": 100.00, "stars": 3 } ],
  "categories":     [ { "category": "Animals", "total": 7, "practiced": 2, "mastered": 2 } ],
  "recentSessions": [ { "id": 33, "status": "COMPLETED", "mode": "MANUAL", "title": "Bird", "emoji": "🐦",
                        "totalScore": 96.0, "stars": 3, "startedAt": "…", "completedAt": "…",
                        "exerciseCount": 1, "attemptCount": 3, "newlyMastered": [] } ]
}
```
Word counts, mastery and tier use the child's **current** language. Attempts, streaks and stars count across all languages.

### `GET /api/v1/children/{id}/dictionary?lang=TL`
Returns every active exercise, plus any inactive ones the child has practised, in learning-first order: LEARNING (HIGH → MEDIUM → LOW priority), then MASTERED, then NEW.
```json
{
  "childId": 1, "language": "EN", "totalWords": 17, "practicedWords": 5, "learningWords": 1,
  "masteredWords": 4, "highPriorityCount": 0, "averageScore": 100.0,
  "entries": [{
    "exerciseId": 4, "targetWord": "Bird", "word": "Bird", "nativeWord": "Ibon",
    "category": "Animals", "emoji": "🐦", "imageUrl": "/words/bird1.webp", "difficulty": 1, "phonemeFocus": "/b/",
    "status": "MASTERED", "priority": "LOW", "attemptCount": 26,
    "bestScore": 100.0, "latestScore": 100.0, "latestTranscript": "the bird is in the tree",
    "latestFeedback": "That was perfect! You said bird so clearly.", "latestTip": null,
    "lastAttemptedAt": "…",
    "levels": [ { "level": 1, "label": "Word", "text": "Bird", "attempts": 10, "bestScore": 100.0, "latestScore": 100.0, "passed": true } ]
  }]
}
```

### `GET /api/v1/children/{id}/recommendations?count=3`
Returns `ExerciseResponse[]` in the order "Practice for me" would use. See the selection rules in [DATA_MODEL.md](DATA_MODEL.md#practice-for-me).

---

## Exercises

### `ExerciseResponse`
```json
{
  "id": 8, "targetWord": "Apple", "nativeWord": "Mansanas", "word": "Mansanas", "language": "TL",
  "category": "Fruits", "emoji": "🍎", "difficulty": 1, "phonemeFocus": "/p/", "instructions": null, "active": true,
  "levels": [
    { "level": 1, "label": "Word",     "prompt": "Anong prutas ito?",        "text": "Mansanas",                    "imageUrl": "/words/apple1.webp" },
    { "level": 2, "label": "Phrase",   "prompt": "Anong kulay ng mansanas?", "text": "Pulang mansanas",             "imageUrl": "/words/apple2.webp" },
    { "level": 3, "label": "Sentence", "prompt": "Ilarawan ang mansanas…",   "text": "Pula at matamis ang mansanas", "imageUrl": "/words/apple3.webp" }
  ]
}
```
`levels` are resolved for `lang` (default `EN`), falling back field by field to English. `imageUrl` paths are served by the frontend (`frontend/public/words/`).

### `GET /api/v1/exercises`
Returns active exercises only. `category` and `difficulty` can be combined. Sorted by difficulty, then English word. Paged:
```json
{ "content": [ /* ExerciseResponse */ ], "page": { "size": 50, "number": 0, "totalElements": 7, "totalPages": 1 } }
```

### `GET /api/v1/exercises/categories`
`[{ "category": "Animals", "wordCount": 7 }, …]`

### `POST /api/v1/exercises`
The English level fields are flat (`level1Prompt`, `level1Text`, `level1ImageUrl`, … `level3ImageUrl`). Also accepts `targetWord` (required), `difficulty` 1–5 (required), `nativeWord`, `category`, `emoji`, `phonemeFocus`, and an optional `tagalog` object with `level{1,2,3}{Prompt,Text}`.

---

## Sessions

### `POST /api/v1/sessions`
```json
{ "childId": 1, "exerciseIds": [4, 8] }         // manual: these words, in this order
{ "childId": 1, "count": 3 }                     // SMART ("Practice for me"): LORO picks 3
{ "childId": 1, "exerciseIds": [4], "language": "TL" }   // override the child's language
```
- Duplicate ids are ignored. Unknown ids return 404, and so does an unknown or removed child.
- **Starting a session cancels the child's other open sessions.**

Returns `201` with a `SessionDetailResponse`:
```json
{ "id": 35, "childId": 1, "status": "IN_PROGRESS", "mode": "SMART", "language": "EN", "speechLocale": "en-US",
  "stars": null, "totalScore": null, "createdAt": "…", "startedAt": "…", "completedAt": null,
  "exercises": [ { "sequenceOrder": 0, "exercise": { /* ExerciseResponse */ } } ],
  "attempts": [ /* AttemptResponse */ ] }
```

### `PATCH /api/v1/sessions/{id}/complete`
Computes `totalScore` (the mean final score of all attempts) and stars (0 with no attempts, otherwise 1–3). It returns the newly mastered words and the current streak:
```json
{ "id": 35, "status": "COMPLETED", "mode": "SMART", "title": "Practice for me", "totalScore": 92.5, "stars": 3,
  "exerciseCount": 3, "attemptCount": 9, "newlyMastered": ["Dog"], "currentStreak": 2, "…": "…" }
```
Returns 409 if the session is already completed or cancelled.

### `PATCH /api/v1/sessions/{id}/cancel`
Marks an open session `CANCELLED`. Returns 409 if it's already completed.

---

## Attempts

### `POST /api/v1/sessions/{id}/attempts`
```json
{
  "exerciseId": 4,
  "level": 2,                          // 1 word · 2 phrase · 3 sentence (default 1)
  "transcript": "bird is flying",      // from the browser's speech recognition
  "audioBase64": "UklGR…",             // optional 16 kHz mono WAV, max ~2 MB encoded
  "audioMimeType": "audio/wav",
  "evaluate": true                     // false = skip Gemini for this attempt
}
```
`transcript` or `audioBase64` is required. The server decides the target text from the session's language and the level, and ignores any client-side score.

**Scoring:**
1. `transcriptScore` = text similarity of the transcript to the target (0–100).
2. If audio was sent and `evaluate` is true, Gemini (`gemini.eval.model`) listens and returns `aiScore`, `heardText`, `aiFeedback` and `aiTip`, in the child's language.
3. `accuracyScore` = `aiScore` when available, otherwise `transcriptScore`. `passed` = `accuracyScore ≥ 70`.

**The audio is never stored.**

`201`:
```json
{
  "id": 42, "sessionId": 33, "exerciseId": 4, "targetWord": "Bird", "level": 1, "language": "EN",
  "targetText": "Bird", "attemptNumber": 3, "transcript": "banana",
  "transcriptScore": 33.33, "aiScore": 20.0, "accuracyScore": 20.0, "passed": false, "evaluated": true,
  "heardText": "banana",
  "aiFeedback": "That was a fun try. Let us try to say bird together.",
  "aiTip": "Try to make your lips into a small circle and say the b sound.",
  "recordedAt": "…", "evaluatedAt": "…"
}
```
Returns 409 if the session isn't open, 400 if the exercise isn't in this session, and 404 for an unknown session. If Gemini fails or is over quota, the attempt is still scored from the transcript (`evaluated: false`).

---

## Text-to-speech

LORO's voice comes from a provider chain, with every line cached on disk (`loro.tts.cache-dir`):
1. **ElevenLabs** (main voice "Jessica", `eleven_v4_turbo` for English and `eleven_flash_v2_5` for Tagalog), with per-word timings, while the monthly budget stays above `elevenlabs.reserve-credits`. At most `elevenlabs.max-concurrency` requests run at once (the free plan allows 2); extra requests queue, and "busy" replies are retried.
2. **Gemini TTS** (`gemini.tts.model`, voice Aoede), with no timings.
3. Otherwise `503`, and the browser's own voice takes over for 60 seconds.

### `POST /api/v1/tts/line`
`{ "text": "Can you say… bird?", "lang": "EN" }` →
```json
{ "audioBase64": "…", "mimeType": "audio/mpeg", "provider": "elevenlabs", "cached": true,
  "words": [ { "text": "Can", "start": 0.0, "end": 0.18 }, { "text": "you", "start": 0.21, "end": 0.33 } ] }
```
`words` drives the karaoke subtitles; it is empty for Gemini (the client estimates timings). Text must be 1–500 characters (400 otherwise).

### `POST /api/v1/tts/speak`
Same body → raw audio (`audio/mpeg` or `audio/wav`), with headers `X-TTS-Cache: HIT|MISS` and `X-TTS-Provider`.

### `GET /api/v1/tts/status`
`{ "available": true, "provider": "elevenlabs", "cachedPhrases": 460, "creditsRemaining": 1900 }` (`creditsRemaining` is -1 when unknown or ElevenLabs is off).

---

## Rewards, stories and the grown-ups corner

### `PATCH /api/v1/children/{id}/settings`
Every field is optional; `null` leaves it unchanged.
```json
{ "language": "TL", "speechRate": 0.9, "dailyGoalWords": 6, "dailyLimitMinutes": 15,
  "voiceDiary": true, "aiConsent": true, "theme": "beach" }
```
`dailyGoalWords` is 1–30, `dailyLimitMinutes` is 0–120 (0 means no limit). `aiConsent: null` means the parent hasn't been asked yet, and the app sends no audio for AI scoring until it is `true`. Theme keys: `meadow`, `beach` (15 ⭐), `jungle` (40), `space` (80), `rainbow` (150); unlock thresholds are enforced in the UI. Returns the updated `ChildResponse`, which now also has `dailyGoalWords`, `dailyLimitMinutes`, `voiceDiary`, `aiConsent` and `theme`.

### `GET /api/v1/children/{id}/today`
```json
{ "wordsPracticed": 3, "goalWords": 5, "goalReached": false, "minutes": 7, "limitMinutes": 15, "overLimit": false,
  "quest": { "date": "2026-12-02", "kind": "PERFECT", "target": 3, "progress": 1, "complete": false, "claimed": false, "rewardStars": 3 } }
```
Quest kinds rotate daily per child: `WORDS` (practise 4 words), `PERFECT` (3 scores ≥ 90), `NEW_WORD` (1 never-tried word), `SENTENCES` (pass 2 level-3 sentences), `STORY` (finish a story). Minutes are estimated per session (first to last attempt, at least 1). The dashboard includes the same object as `today`, and `totalStars` now counts quest and story stars too.

### `POST /api/v1/children/{id}/quest/claim`
→ `{ "starsEarned": 3, "firstTime": true, "totalStars": 23 }`. Returns 409 if the quest isn't finished; claiming again earns 0.

### Stories
`GET …/stories` returns `StoryResponse[]`:
```json
{ "id": "animal-friends", "category": "Animals", "emoji": "🌳", "title": "LORO Meets the Animals", "language": "EN", "completed": false,
  "pages": [ { "before": "Woof woof! Running in the grass, LORO saw a…", "word": "Dog", "after": "", "exerciseId": 1, "imageUrl": null, "emoji": "🐶",
               "targetWord": "Dog",
               "scene": { "bg": "meadow", "loro": { "pose": "curious", "x": 4, "y": 36, "w": 30 }, "word": { "x": 52, "y": 38, "w": 36 } } } ] }
```
`targetWord` (English) picks the word's drawing. `scene` is the picture-book layout, passed through from the seed file unchanged; see [ASSETS.md](ASSETS.md#how-the-art-kit-works-for-changing-drawings).
Stories live in `seed/stories.json` (EN and TL, with `{}` marking the word slot). `POST …/complete` records the finish; it gives +2 ⭐ the first time per story and language, and always counts toward a `STORY` quest.

### `GET /api/v1/children/{id}/report?days=7`
Minutes, sessions, tries, words practised, average score versus the previous period, days practised, streak, stars, tier, a per-day breakdown, words newly mastered, **sounds** (grouped by `phonemeFocus`: `STRONG` ≥ 80, `WORKING` ≥ 60, `PRACTICE` < 60, `NEW`), the strongest words, and words that need practice (still learning, latest score < 80).

### Voice diary
When `voiceDiary` is on, every attempt with audio is considered. Per child, word, level and language the server keeps the **FIRST** recording and the **BEST** one since (a better score replaces it). Files are stored under `loro.voice-diary.dir`. `GET …/voice-diary` returns `[{ exerciseId, word, emoji, level, targetText, language, first: { id, score, recordedAt }, best: … }]`.

