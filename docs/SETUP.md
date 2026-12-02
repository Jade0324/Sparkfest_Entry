# Local Setup

How to get LORO running on a dev machine. Verified on Windows 11 with JDK 25, Node 24 and MySQL 8.0 (December 2026).

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| JDK | 21 or newer | `java` on PATH is enough |
| Maven | not needed | use `backend/mvnw.cmd` (Windows) or `backend/mvnw` |
| Node.js | 20.19+ / 22+ | for Vite 8 |
| MySQL | 8.x | running on `localhost:3306` |
| Browser | Chrome or Edge recommended | best speech recognition. Other browsers still work through AI scoring of the recording. |
| Gemini API key | from [Google AI Studio](https://aistudio.google.com) | Pronunciation feedback and the fallback voice. Without it the app still works, using transcript-only scoring. |
| ElevenLabs API key | optional, from [elevenlabs.io](https://elevenlabs.io) | LORO's main voice with karaoke word timings. The free plan (10,000 credits a month) covers the whole voice pack. Without it LORO uses the Gemini voice, then the browser's. |

## 1. Configure the backend

`application.properties` activates the `local` profile, which reads `backend/src/main/resources/application-local.properties`. That file is **gitignored**:

```powershell
cd backend/src/main/resources
copy application-local.properties.example application-local.properties
```

Set your MySQL password, Gemini key and (optionally) `elevenlabs.api.key` in it. The models, cache folder and other settings already have defaults in `application.properties` (see [ARCHITECTURE.md](ARCHITECTURE.md#profiles--configuration)).

## 2. Database

Nothing to do manually:
- `createDatabaseIfNotExist=true` creates `sparkfest_db`;
- Hibernate creates and updates the tables;
- on every start, **`DataSeeder` loads the 17-word library** (Animals, Fruits, Things, in English and Tagalog) from `seed/exercises.json` and migrates any data from the hackathon version.

A fresh database starts with no child profiles. Create one in the app ("Add a child").

## 3. Run

Use two terminals:

```powershell
# Terminal 1 — backend → http://localhost:8080
cd backend
.\mvnw.cmd spring-boot:run

# Terminal 2 — frontend → http://localhost:5173
cd frontend
npm install        # first time
npm run dev
```

Open **http://localhost:5173**, allow the microphone, then pick or create a profile.
Tip: `http://localhost:5173/?child=1` opens straight into child 1's profile.

### Checks

```bash
curl http://localhost:8080/actuator/health        # {"status":"UP"}
curl http://localhost:8080/api/v1/exercises/categories
curl http://localhost:8080/api/v1/tts/status      # {"available":true,...}
```

### First run: LORO's voice pack and sounds (optional, once)

```powershell
cd frontend
node scripts/voice-pack.mjs --dry-run   # how many lines / credits
node scripts/voice-pack.mjs             # backend must be running; caches every scripted line
```
The sound effects and music in `frontend/public/sfx/` are already in the repo. To regenerate them, run `node scripts/generate-sfx.mjs --key-file <path-to-key>`; existing files are skipped.

### Grown-ups corner
Settings → **Grown-ups** (or the purple card on Home). Answer the multiplication, then **Controls**: allow AI listening, set the daily goal and time limit, and turn on the voice diary. Until AI listening is allowed, recordings are not sent to Gemini.

## 4. Tests & quality

```powershell
cd backend;  .\mvnw.cmd test        # unit + end-to-end API tests on in-memory H2 (no MySQL, Gemini mocked)
cd frontend; npm run lint; npm run build
```

CI (`.github/workflows/ci.yml`) runs the same on every push to `main` and on every pull request.

## 5. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `Communications link failure` | MySQL isn't running. Start the `MySQL80` service. |
| `Access denied for user 'root'` | Wrong password in `application-local.properties` |
| LORO's voice changes mid-session | A line wasn't in the voice pack and ElevenLabs was busy or over budget, so the Gemini voice spoke it. Run the voice pack; check `GET /api/v1/tts/status` (`creditsRemaining`). |
| LORO sounds robotic | Both server voices are unavailable (keys or quotas). Check Settings → "LORO's voice" and the `[TTS]` lines in the backend log. Lines LORO has said before keep playing from the cache. |
| Log shows `ElevenLabs HTTP 429` | Too many requests at once. Keep `elevenlabs.max-concurrency` at your plan's limit (free 2, Starter 3). |
| No AI score, only the transcript | AI listening isn't allowed yet: Grown-ups → Controls → Allow. |
| Log shows `HTTP 429 quota exceeded` | The free-tier Gemini limits were hit. The app falls back automatically and retries after 60 s. Wait, or use a billed key. |
| Log shows `HTTP 404 … no longer available` | Google retired a model. List the models your key can use (`GET https://generativelanguage.googleapis.com/v1beta/models` with header `x-goog-api-key`) and set `gemini.eval.model` / `gemini.tts.model`. |
| No score feedback, only "Great job!" | AI listening isn't allowed (Grown-ups → Controls), or Gemini evaluation failed or was rate-limited (the free tier allows 15 requests a minute), so only the transcript score was used. |
| "Microphone is blocked" | Allow the mic for `localhost:5173` in the browser's site settings |
| Port 8080 or 5173 in use | Stop the other process, or run the backend with `--server.port=8081` and set `VITE_API_URL=http://localhost:8081` in `frontend/.env.local` |
| CORS error after changing ports | Add the origin to `loro.cors.allowed-origins` |

## Deployment notes (not set up yet)

Without the `local` profile, the backend reads PostgreSQL settings from `DATABASE_URL`, `DATABASE_USERNAME` and `DATABASE_PASSWORD`, plus `GEMINI_API_KEY`, `PORT` and `CORS_ORIGINS`. Set `SPRING_PROFILES_ACTIVE=prod` (or any value other than `local`). Build the frontend with `VITE_API_URL` pointing at the API. **Add authentication before any public deployment** (see [REVIEW.md](REVIEW.md)).
