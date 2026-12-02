# 4Ps - LORO - Speech Progress Buddy

*This project was developed for SparkFest 2026 and is still being developed.*

**LORO** is a voice-driven speech practice companion for children with speech delays. LORO is a friendly parrot mascot. A child picks a topic and a word, and LORO guides them through three levels (**word → phrase → sentence**). LORO speaks each prompt aloud, listens to the child, scores the attempt, and responds with praise or a slow model pronunciation. Progress is tracked per word and per session.

## 📖 Project Brief

LORO turns screen time from passive consumption into active, voice-driven practice that helps children structure and articulate words.

### The Problem
* **Speech Delay Crisis:** Speech delay is the most common developmental issue among preschoolers, affecting 5% to 8% of children at age 4.5. Up to 60% of affected children do not naturally catch up, leading to long-term academic and social risks.
* **Impact of Excessive Screen Time:** Research shows children exposed to more than 4 hours of screen time daily have a 40% prevalence rate of speech delay.
* **Environmental Confusion:** Inconsistent linguistic exposure, often made worse by passive media, causes speech blocks and vocabulary retrieval bottlenecks.
* **Lack of Accessible Intervention:** Speech therapy is often cost-prohibitive, and current digital tools lack phoneme-level voice recognition and child-friendly interfaces.

---

## ✅ What's built (v4)

| Feature | |
|---|---|
| 👧 **Child profiles**: "Who's practising?", with name, age, a buddy avatar and language. No passwords yet. | ✅ |
| 🧩 **Language separation**: each child practises in **English *or* Tagalog**. Prompts, targets, LORO's voice, speech recognition and AI feedback all follow the chosen language. | ✅ |
| 🗣️ **3-level sessions**: word → phrase → sentence, with animated art. LORO greets the child by name and speaks every prompt; the subtitles light up word by word (karaoke) and LORO bobs as he talks. | ✅ |
| 🦜 **A LORO who listens**: a live mic meter, "hear yourself" (the child's recording vs LORO's), and a hint ladder: slow model, then the word in parts ("Ba… na… na!"), then celebrating effort. Tap LORO and he reacts. | ✅ |
| 🤖 **AI pronunciation feedback**: once a grown-up allows it, Gemini scores the recording (score, what was heard, a warm comment and a mouth tip). A browser transcript score is the fallback. | ✅ |
| 🎙️ **ElevenLabs voice + sound**: LORO's voice with word timings, a pre-generated voice pack (practice costs no credits), 13 sound effects and a music loop | ✅ |
| 🏝️ **Adventure map & stories**: topics are illustrated islands with their words living on them (a star for each mastered word); picture-book stories where LORO acts in every scene and the pictured word jumps for joy when the child says it | ✅ |
| 🎨 **A picture for every sentence**: all 17 words have three pictures (the thing → doing something → the full sentence as a scene), and they move ("living pictures": the dog runs, the fish swims, the lion roars). Pictures are never hidden: the child always sees what to say, and the picture celebrates when they say it. Blueprint SVG art, easy to replace ([docs/ASSETS.md](docs/ASSETS.md)) | ✅ |
| 🧸 **Make-a-scene**: drag word stickers onto a scene; LORO says what you made ("The cat is on the house!" / "Nasa ibabaw ng bahay ang pusa!") and the child says it back. Teaches on / in / under / next to | ✅ |
| 🖍️ **Colouring**: every word as a colouring page; LORO names each crayon colour; finished pictures become the child's stickers; printable sheets | ✅ |
| 🎁 **Rewards**: daily quest with a treasure chest, sticker book, LORO's nest scenes unlocked with stars | ✅ |
| 🪄 **Practice for me**: LORO picks the words the child struggles with most, then new words, then review | ✅ |
| ⭐ **Motivation**: stars per session, daily streaks, tiers (Hatchling → Sky Captain), confetti, 19 expressive LORO poses | ✅ |
| 📖 **Word book**: every word with New / Learning / Mastered status, per-level best scores and LORO's latest feedback | ✅ |
| 📊 **Progress**: weekly activity, score trend, mastery by topic | ✅ |
| 👪 **Grown-ups corner**: weekly report with per-sound progress and home tips (printable), voice diary (first vs best recording), daily goal and time limit (LORO gets sleepy), AI-listening consent, printable certificates | ✅ |
| ⚙️ **Settings**: language, LORO's speaking speed, sounds, music, voice status | ✅ |
| 🔐 Accounts and authentication | ⏸️ next phase |

## 🔭 Vision (not built yet)
* 📊 **Clinical metrics:** phoneme-level error heatmaps, words-per-minute, hesitation tracking.
* 🧠 **Adaptive tutoring:** difficulty and pacing based on comfort and frustration markers.
* 👩‍⚕️ **Therapist dashboard** (the parent report is built).
* 📱 **PWA / offline-first.**

See **[docs/REVIEW.md](docs/REVIEW.md)** for the full system review and a phased roadmap.

---

## 🛠️ Tech Stack
* **Frontend:** React 19, React Router 7, Vite 8, Tailwind CSS 4 (Fredoka / Nunito), Web Speech API, AudioWorklet recording
* **Backend:** Java 21, Spring Boot 4.1 (Web MVC, Data JPA, Validation, Actuator), Lombok, JUnit + H2 tests
* **Database:** MySQL 8 (local) / PostgreSQL (deployment-ready config)
* **AI:** Google Gemini API: Gemini 3.1 Flash Lite (pronunciation scoring) and Gemini 3.8 Flash TTS (fallback voice); **ElevenLabs** (LORO's voice with word timings, sound effects, music)

## 🚀 Quickstart

Prerequisites: JDK 21+, Node 20.19+, MySQL 8 running locally, a Gemini API key, and Chrome or Edge.

```powershell
# 1. Backend config (gitignored): copy the template, then add your MySQL password + Gemini key
copy backend\src\main\resources\application-local.properties.example backend\src\main\resources\application-local.properties

# 2. Start the backend → http://localhost:8080
cd backend
.\mvnw.cmd spring-boot:run          # macOS/Linux: ./mvnw spring-boot:run

# 3. Start the frontend → http://localhost:5173 (in a second terminal)
cd frontend
npm install
npm run dev
```

4. Open **http://localhost:5173** in Chrome, allow the microphone, then pick or add a child profile.
5. The word library (17 words in English and Tagalog) loads automatically on first start. Run the tests with `cd backend; .\mvnw.cmd test`.

## 📚 Documentation

| Doc | What's inside |
|---|---|
| [docs/SETUP.md](docs/SETUP.md) | Full local setup, configuration, seed data, troubleshooting |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System diagram, backend layers, screen flow, learning-session and TTS sequence diagrams |
| [docs/API.md](docs/API.md) | Every REST endpoint with request/response examples |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md) | ER diagram, tables, the 3-level exercise model, scoring rules |
| [docs/ASSETS.md](docs/ASSETS.md) | The blueprint art kit, the art brief for each word, and how to swap in real artwork |
| [docs/REVIEW.md](docs/REVIEW.md) | Code review findings (by severity) and the roadmap |

---

## 👥 Team Members
**Team Name:** 4Ps
* **John David G. Romero** - Full-Stack Integration & Scrum Master
* **Shiraine Mariaine Q. Bituin** - Frontend Development & UI/UX Design
* **Tomas Josh B. Flordeliza** - Frontend Development & UI/UX Design
* **Carl Ivan J. Ibias** - DevOps, Deployment, MySQL & QA Testing

## ☁️ Google Technologies Used
* **Gemini API:** LORO's voice (Gemini TTS) and multimodal audio understanding to score a child's pronunciation and write child-friendly feedback in English or Tagalog.
* **Google AI Studio:** used for rapid prototyping and for refining conversational prompt personas.

## 🤖 AI Disclosure
In accordance with hackathon submission rules:
* **Core AI Engine:** The Gemini API evaluates children's recorded speech (pronunciation score, feedback and tips) and provides a fallback voice. ElevenLabs generates LORO's main voice, the sound effects and the music.
* **Development Assistance:** AI coding assistants were used for boilerplate code generation, debugging, Spring Boot/React integration, and documentation.
* **Prototyping:** Google AI Studio was used for testing and refining conversational prompt personas.
