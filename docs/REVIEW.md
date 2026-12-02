# System Review & Roadmap

*The first review was in December 2026, of the hackathon build at commit `88aa1e7`. The LORO v2 overhaul on branch `feature/loro-v2` addressed most of it; this page tracks what was fixed, what was deliberately deferred, and what comes next.*

Legend: ✅ fixed in v2 · ⏸️ deferred on purpose · 🔜 next

---

## Findings and status

### Critical / high
| # | Finding | Status |
|---|---|---|
| 1 | MySQL root password in public git history (`ac6f3ba`, `b0284ec`) | ⏸️ **Deferred: security comes later.** Rotate it and create a non-root DB user before any deployment. |
| 2 | Root `node_modules/` (~5,200 files) committed, plus a stray root `package.json` | ✅ Removed and untracked. The root `.gitignore` now covers `node_modules/`, `target/`, `dist/` and `.env`. |
| 3 | Assets only worked in dev (`/src/assets/...` strings); ~52 MB of GIFs | ✅ Assets are imported or served from `public/`. GIFs were converted to animated WebP and the sprite sheets cut into 19 poses: **52 MB → 1.7 MB**, with the same art. `npm run build` verified. |
| 4 | No identity: hardcoded child #1, demo login | ✅ Child profiles ("Who's practising?") with CRUD, and child #1's legacy history migrated to a real profile. ⏸️ Passwords and auth are deferred. |
| 5 | README promised features that didn't exist; Gemini evaluation was dead code | ✅ AI pronunciation scoring works end to end (score, what was heard, feedback, tip, in English or Tagalog). The README now lists only what's built. |
| 6 | Seed data only in one local DB | ✅ `seed/exercises.json` plus an idempotent `DataSeeder` |

### Backend
| # | Finding | Status |
|---|---|---|
| B1–B3 | 500s for not-found, bad input and a null `exerciseIds` | ✅ Proper 400/404/405/409 mapping, verified by tests. A missing `exerciseIds` now means "Practice for me". |
| B4 | Attempts didn't store the level | ✅ `level`, `language`, `targetText`; legacy rows backfilled |
| B5 | DTO gaps (`category`, `nativeWord`, `createdAt`) | ✅ |
| B6 | Exercise filters ignored `isActive` and couldn't combine | ✅ |
| B7 | Abandoned sessions stuck `IN_PROGRESS` | ✅ A new session cancels open ones, there's a cancel endpoint, and stale sessions are cleaned at startup |
| B8 | Dashboard N+1 | ✅ Batched queries |
| B9 | Duplicate "latest attempt" on timestamp ties | ✅ Progress is computed by attempt id order |
| B10 | Duplicated mappers | ✅ A single `DtoMapper` |
| B11 | Hand-built Gemini JSON, key in URL, string-search parsing | ✅ `RestClient`, Jackson, `x-goog-api-key` header, timeouts, configurable models |
| B12 | Every TTS call paid | ✅ Disk cache (repeats in ~10 ms), a 60 s back-off after quota errors, and client-side prefetching |
| B13 | Prod config (`show-sql`), stale Postgres `schema.sql` | ✅ `show-sql` off, `schema.sql` removed (Hibernate manages the schema) |
| B14 | No tests, no CI | ✅ 19 tests (scoring, levels, full API flow on H2 with Gemini mocked) plus a GitHub Actions workflow |
| B15 | Hardcoded CORS with credentials | ✅ Configurable origins, no credentials |

### Frontend
| # | Finding | Status |
|---|---|---|
| F1 | Home was mock data | ✅ Real dashboard: streak, stars, tier journey, week view, recent sessions |
| F2 | Dictionary read only the last session from localStorage | ✅ The word book uses the backend: every word, per-level progress, real AI feedback |
| F3 | Three different "mastered" thresholds | ✅ One definition: all 3 levels passed (`Scoring.java`) |
| F4 | API URL hardcoded ×7 | ✅ `lib/api.js` with `VITE_API_URL` |
| F5 | No routing | ✅ React Router with real URLs; back button and refresh work |
| F6 | Settings did nothing | ✅ Language, speech speed (saved per child), AI toggle, voice test with LORO's real voice |
| F7 | 900-line `LearningSession.jsx` | ✅ Rebuilt: `Session.jsx`, plus `useLoro`, `useSpeechRecognition` and `useAudioRecorder` hooks |
| F8 | Silly default texts ("Apple flying"); 404s for missing GIFs | ✅ Content comes from the seed; images resolve server-side, with an emoji fallback |
| F10 | English-only recognition | ✅ `fil-PH` recognition, Tagalog voice and Tagalog AI feedback |
| F12 | Lint warnings, no CI | ✅ Lint clean, and CI runs it |
| — | UI | ✅ **Bold redesign** around LORO's art: new palette, Fredoka type, 3D buttons, 19 expressive poses, subtitles, confetti, phone frame on desktop |

---

## v3: immersion and the grown-ups corner

Built on the same branch after v2, focused on making LORO feel alive and keeping parents in the loop.

| Area | What changed |
|---|---|
| **LORO talks** | ElevenLabs voice ("Jessica") with word timings. Subtitles light up word by word. LORO bobs with the loudness of his own voice, greets the child by name, varies his lines, and reacts when tapped. |
| **Practice loop** | A hint ladder: feedback, then the word in parts ("Ba… na… na!"), then celebrating effort. "Hear yourself" plays the child's recording next to LORO's. A live mic meter. Perfect-score lines. |
| **Sound** | 13 ElevenLabs sound effects plus a music loop (never during practice). Toggles in Settings. |
| **Rewards** | Daily quest with a treasure chest (+3 ⭐), sticker book (one per mastered word), LORO's nest (5 scenes unlocked by stars, used as practice and story backgrounds). |
| **Adventure map** | Topics became islands on a sea route, with LORO's boat at the next island to explore. |
| **Stories** | Three read-along stories (EN/TL) where the child says the pictured words to move the story along (+2 ⭐). |
| **Grown-ups corner** | Math gate, weekly report (minutes, sounds with home tips, strongest and needs-practice words, printable), voice diary (first vs best recording), daily goal and time limit (LORO gets sleepy), AI-listening consent, printable certificates. |
| **Privacy default** | Audio is uploaded only after a grown-up allows AI listening or turns on the voice diary. |
| Tests | 25 backend tests (new: settings, quests and stars, stories, report, voice diary, ElevenLabs alignment). |

---

## Known limitations

- **No authentication or authorization**: anyone who can reach the API can read or change any child's data. Deferred on purpose; required before deployment.
- **Gemini free-tier quotas** are small. The TTS cache and fallbacks keep the app working, but heavy use needs a billed key. Preview and versioned model names get retired; they're set in `application.properties`.
- **Tagalog content** was written without a native-speaker review. Review `seed/exercises.json` and the TL strings in `frontend/src/lib/i18n.js`.
- Speech recognition quality varies by browser; Chrome and Edge are best. Other browsers rely on AI scoring of the recording.
- Children's audio goes to Gemini only after a grown-up allows AI listening in the grown-ups corner. The voice diary stores recordings on the server's disk when switched on.
- **ElevenLabs free plan**: 10,000 credits a month and 2 requests at once. The voice pack uses about 6,700; new dynamic lines (AI feedback) use the rest down to a 1,000-credit reserve, then the Gemini voice takes over (a different voice). The free plan can't create custom voices, so LORO uses the premade voice "Jessica".
- The grown-ups corner is English only; the math gate keeps kids out but isn't security.
- Gemini's free tier allows 15 scoring requests a minute; beyond that, attempts fall back to transcript scoring.
- Only 6 of 17 words have animated art; the rest use emoji.
- No end-to-end UI tests yet (backend API flow is covered).

## Roadmap

### 🔜 Next: hardening (before real users)
- [ ] Rotate the DB password; use a non-root DB user
- [ ] Parent accounts and auth (e.g. Spring Security + JWT or session cookies); ownership checks on `/children/*` and `/sessions/*`
- [x] ~~A parent consent screen for voice recording / AI processing~~ (grown-ups corner → Controls)
- [ ] Rate limiting on `/tts` and `/attempts`
- [ ] Flyway migrations instead of `ddl-auto=update`
- [ ] Playwright UI tests for the session flow

### Content & polish
- [ ] Native-speaker review of the Tagalog content and stories; more topics (colours, body, family, food) and stories
- [ ] Art for the remaining words in the same style
- [x] ~~Pre-warm the TTS cache~~ → `scripts/voice-pack.mjs`
- [x] ~~Sound effects~~ → ElevenLabs SFX + music
- [ ] A designed custom LORO voice (needs a paid ElevenLabs plan), then re-run the voice pack
- [ ] Tagalog grown-ups corner

### Vision features
- [ ] Phoneme-level analytics: store per-sound errors from the Gemini evaluation and show a heatmap (`phonemeFocus` is already in the data)
- [ ] Adaptive difficulty: unlock difficulty 2–3 words as tiers rise
- [ ] Therapist dashboard on the existing `Therapist` entity (the parent report is done)
- [ ] PWA: install to home screen, offline exercises and cached audio
- [ ] Deployment (Render or similar) with PostgreSQL; the env-var config is ready
