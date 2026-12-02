# LORO — frontend

React 19 + Vite 8 + Tailwind CSS 4. See the [root README](../README.md) and [docs/](../docs/) for the full picture.

```bash
npm install
npm run dev      # http://localhost:5173 (expects the backend on :8080)
npm run lint     # oxlint
npm run build    # production build → dist/
```

Point at another backend with `VITE_API_URL` (copy `.env.example` to `.env.local`).

## Structure

```
src/
├── App.jsx                 routes + phone frame
├── context/AppContext.jsx  active child profile, settings, i18n `t()`
├── pages/                  one file per screen (Session.jsx is the practice flow)
├── components/ui.jsx       design-system pieces: Button, Loro, SpeechBubble, Card, …
├── hooks/
│   ├── useLoro.js              LORO's voice (Gemini TTS via backend → browser fallback)
│   ├── useSpeechRecognition.js browser speech-to-text (en-US / fil-PH)
│   ├── useAudioRecorder.js     16 kHz WAV capture for AI pronunciation scoring
│   └── useAsync.js, useStartSession.js
├── lib/                    api client, EN/TL strings, avatars, topics, WAV encoder
└── assets/loro/            LORO poses (cut from the original sprite sheets) + animations
public/words/               animated word art (apple1.webp …), referenced by the backend seed
```

The `<Loro pose="…">` component takes any file name in `assets/loro/` (`idle`, `hello`, `wave`, `talk`, `listen`, `think`, `cheer`, `laugh`, `thumbsup`, `wow`, `sing`, `sleep`, `fly`, `perch`, `search`, `curious`, `dizzy`, `walk`, `side`, `head`, plus `idle-anim` / `flap-anim`).

## Scripts

| Command | What it does |
|---|---|
| `node scripts/voice-pack.mjs [--dry-run] [--lang EN]` | Speaks every scripted LORO line once through the backend so it is cached (ElevenLabs voice + word timings). Run after changing LORO's lines, the seed words or the stories. |
| `node scripts/generate-sfx.mjs --key-file <path>` | Generates the sound effects and music in `public/sfx/` with ElevenLabs (skips files that exist; `--force <name>` remakes one). |
