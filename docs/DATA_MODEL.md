# Data Model

Hibernate generates the schema from the JPA entities in [`backend/src/main/java/com/sparkfest/backend/models/`](../backend/src/main/java/com/sparkfest/backend/models/) (`ddl-auto=update`; new columns are additive and nullable). [`DataSeeder`](../backend/src/main/java/com/sparkfest/backend/seed/DataSeeder.java) loads content and migrates legacy data on every startup, safely and idempotently.

## ER diagram

```mermaid
erDiagram
    CHILDREN ||..o{ SESSIONS : "child_id"
    SESSIONS ||--o{ SESSION_EXERCISES : contains
    EXERCISES ||--o{ SESSION_EXERCISES : "used in"
    EXERCISES ||--o{ EXERCISE_TRANSLATIONS : "translated as"
    SESSIONS ||--o{ ATTEMPTS : records
    EXERCISES ||--o{ ATTEMPTS : "attempted for"
    CHILDREN ||..o{ REWARD_EVENTS : "child_id"
    CHILDREN ||..o{ VOICE_CLIPS : "child_id"
    EXERCISES ||--o{ VOICE_CLIPS : "recording of"

    CHILDREN {
        bigint id PK
        varchar full_name
        smallint age
        varchar avatar
        varchar language "EN | TL"
        double speech_rate "0.5-1.5"
        smallint daily_goal_words "default 5"
        smallint daily_limit_minutes "0 = none"
        bool voice_diary "opt-in"
        bool ai_consent "null = not asked"
        varchar theme "nest scene"
        bool is_active "soft delete"
    }
    EXERCISES {
        bigint id PK
        varchar target_word "English"
        varchar native_word "Tagalog"
        varchar category
        varchar emoji
        smallint difficulty "1-5"
        varchar phoneme_focus
        varchar syllables "Ba·na·na"
        varchar level1_prompt "and level1_text, level1_image_url"
        varchar level2_prompt "…"
        varchar level3_prompt "…"
        bool is_active
    }
    EXERCISE_TRANSLATIONS {
        bigint id PK
        bigint exercise_id FK
        varchar language "TL"
        varchar level1_prompt "and level1_text … level3_text"
        varchar syllables "Sa·ging"
    }
    REWARD_EVENTS {
        bigint id PK
        bigint child_id
        varchar type "QUEST | STORY"
        varchar ref_key "date or story|LANG|date (unique per child+type)"
        smallint stars
        datetime created_at
    }
    VOICE_CLIPS {
        bigint id PK
        bigint child_id
        bigint exercise_id FK
        smallint level
        varchar language
        varchar kind "FIRST | BEST"
        bigint attempt_id
        decimal score
        varchar file_name "under loro.voice-diary.dir"
        datetime recorded_at
    }
    SESSIONS {
        bigint id PK
        bigint child_id
        varchar status "PENDING|IN_PROGRESS|COMPLETED|CANCELLED"
        varchar mode "MANUAL|SMART"
        varchar language
        decimal total_score
        smallint stars "0-3"
        datetime started_at
        datetime completed_at
    }
    SESSION_EXERCISES {
        bigint id PK
        bigint session_id FK
        bigint exercise_id FK
        smallint sequence_order
    }
    ATTEMPTS {
        bigint id PK
        bigint session_id FK
        bigint exercise_id FK
        smallint level "1-3"
        varchar language
        varchar target_text
        text transcript
        decimal transcript_score
        decimal ai_score
        decimal accuracy_score "final"
        bool passed
        varchar heard_text
        text ai_feedback
        varchar ai_tip
        datetime recorded_at
    }
```

`therapists` also exists (an unused entity kept for the therapist-dashboard roadmap item). `sessions.child_id` is a plain column with no FK, so the service layer validates it (an unknown child returns 404).

## The 3-level exercise model

| Level | Label | Example (EN) | Example (TL) |
|---|---|---|---|
| 1 | Word | "What animal is this?" → **Bird** | "Anong hayop ito?" → **Ibon** |
| 2 | Phrase | "What is the bird doing?" → **Bird is flying** | → **Lumilipad ang ibon** |
| 3 | Sentence | "Can you say a full sentence?" → **The bird is in the tree** | → **Nasa puno ang ibon** |

`Exercise.levelFor(language, level)` resolves each prompt, text and image, falling back field by field: Tagalog translation → English → defaults. Images fall back to the previous level's image, and the frontend shows the exercise's `emoji` when there is no image at all.

### Content source
[`backend/src/main/resources/seed/exercises.json`](../backend/src/main/resources/seed/exercises.json) holds 17 words in 3 topics, with English and Tagalog levels, emoji and image paths. On startup the seeder:
- creates missing exercises (matched by `targetWord`, case-insensitive);
- **fills only empty fields** on existing ones, so edits made in the database are never overwritten;
- adds a missing Tagalog translation.

To add a word, append it to the JSON and restart (or `POST /api/v1/exercises`). The Tagalog content was written for children; have a native speaker review it.

## Scoring rules

Every rule lives in [`support/Scoring.java`](../backend/src/main/java/com/sparkfest/backend/support/Scoring.java):

| Rule | Value |
|---|---|
| Transcript score | Levenshtein similarity after normalising (lower-case, no accents or punctuation). For one-word targets, the best single spoken word counts ("a dog!" → 100 for "Dog"). |
| AI score | Gemini rates the recording 0–100 against the exact target text (85+ clear, 70–84 small errors, 40–69 partial, <40 wrong or silence) |
| Final score | AI score if evaluated, otherwise transcript score |
| Pass | final ≥ **70** |
| Session score | mean final score of the session's attempts |
| Stars | 0 if no attempts · **3** ≥ 90 · **2** ≥ 70 · **1** otherwise |
| Word status | **NEW** (no attempts) · **LEARNING** · **MASTERED** = every level passed at least once (per language) |
| Priority | latest score **HIGH** < 60 · **MEDIUM** < 80 · **LOW** ≥ 80 |
| Tiers (mastered words) | Hatchling 0 · Fledgling 3 · Flyer 8 · Sky Captain 14 |
| Streak | consecutive days with ≥ 1 attempt, ending today (or yesterday, so the streak isn't shown as broken before today's practice) |
| Total stars | session stars + quest chests (3 each) + first-time stories (2 each) |
| Daily quest | one per day per child, rotating: practise 4 words · 3 scores ≥ 90 · 1 new word · pass 2 sentences · finish a story |
| Today's minutes | per session, first to last attempt (at least 1 minute) |
| Nest themes | meadow 0 · beach 15 · jungle 40 · space 80 · rainbow 150 total stars |

### Practice for me
`ProgressService.recommend` picks words in this order:
1. **struggling**: LEARNING words with HIGH priority, lowest latest score first;
2. **new**: easiest difficulty first;
3. **improving**: other LEARNING words, lowest score first;
4. **review**: MASTERED words, least recently practised first.

### Stories
[`seed/stories.json`](../backend/src/main/resources/seed/stories.json) holds three short read-along stories, one per topic, in English and Tagalog. A page's `{}` marks the word the child says, and `word` names the exercise (by English `targetWord`), so the picture and the localised word come from the library. Edit the JSON and restart; there is no table.

### Voice diary
Opt-in per child (`voice_diary`). For each child, word, level and language the server keeps the first recording and the best one since. A better score replaces the BEST clip and deletes its old file. Parents can delete everything from the grown-ups corner.

## Legacy data migration (automatic)
The hackathon build stored attempts without a level and everything under a non-existent child #1. On startup the seeder:
- infers `level` for old attempts by matching the transcript against each level's text, and sets the language to EN;
- creates a profile ("Juan") for orphaned child-#1 history;
- gives stars to old completed sessions from their saved scores;
- cancels sessions left `IN_PROGRESS` for more than 6 hours.
