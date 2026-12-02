// LORO's voice pack: speaks every scripted line once through the backend so it is cached on
// disk (ElevenLabs voice + word timings). Afterwards practice costs no voice credits.
//
//   node scripts/voice-pack.mjs --dry-run      # count lines and estimated credits
//   node scripts/voice-pack.mjs                # generate (backend must be running)
//   API=http://localhost:8080 node scripts/voice-pack.mjs --lang EN
import { LORO_LINES } from '../src/lib/i18n.js';
import { COLOUR_NAMES, SCENE_PROPS } from '../src/lib/sceneWords.js';

const API = (process.env.API ?? 'http://localhost:8080').replace(/\/$/, '');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const onlyLang = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : null;
const LANGS = onlyLang ? [onlyLang] : ['EN', 'TL'];

const get = async (path) => {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
  return res.json();
};
const fill = (s, vars) => Object.entries(vars).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)), s);
const variants = (v) => (Array.isArray(v) ? v : v ? [v] : []);

/** Mirrors Session.jsx partsFor(). */
function hintLine(exercise, level, text) {
  let parts;
  if (level === 1) {
    parts = (exercise.syllables || text).split('·').map((p) => p.trim()).filter(Boolean);
    if (parts.length < 2) parts = [text, text];
  } else {
    parts = text.split(/\s+/).filter(Boolean);
  }
  return `${parts.join('… ')}!`;
}

const children = await get('/api/v1/children');
const lines = new Map(); // "LANG|text" → { lang, text }
const add = (lang, text) => {
  const clean = text?.replace(/\s+/g, ' ').trim();
  if (clean) lines.set(`${lang}|${clean}`, { lang, text: clean });
};

for (const lang of LANGS) {
  const L = LORO_LINES[lang];
  const templated = new Set(['introName', 'welcomeBack', 'canYouSay', 'done', 'storyTogether', 'word', 'wordsPlural', 'toPhrase', 'toSentence']);
  Object.entries(L).forEach(([k, v]) => !templated.has(k) && variants(v).forEach((s) => add(lang, s)));
  for (let n = 1; n <= 5; n++) add(lang, fill(L.done, { n, words: n === 1 ? L.word : L.wordsPlural }));
  children.filter((c) => c.language === lang).forEach((c) => {
    add(lang, fill(L.introName, { name: c.name }));
    add(lang, fill(L.welcomeBack, { name: c.name }));
  });

  const page = await get(`/api/v1/exercises?lang=${lang}&size=200`);
  for (const ex of page.content) {
    ex.levels.forEach((lv) => {
      add(lang, lv.text);
      if (lv.level === 1) {
        add(lang, lv.prompt);
        add(lang, fill(L.canYouSay, { target: lv.text }));
      } else {
        add(lang, `${lv.level === 2 ? L.toPhrase : L.toSentence} ${lv.prompt}`);
      }
      add(lang, hintLine(ex, lv.level, lv.text));
    });
  }

  // Colouring (LORO names each crayon) and Make-a-scene (LORO names each sticker)
  const cap = (w) => `${w.charAt(0).toUpperCase()}${w.slice(1)}!`;
  Object.values(COLOUR_NAMES).forEach((c) => add(lang, cap(c[lang])));
  Object.values(SCENE_PROPS).forEach((p) => add(lang, cap(p[lang])));
  page.content.forEach((ex) => add(lang, cap(ex.word.toLowerCase())));
  add(lang, 'LORO!');

  if (children[0]) {
    const stories = await get(`/api/v1/children/${children[0].id}/stories?lang=${lang}`);
    for (const st of stories) {
      add(lang, st.title);
      st.pages.forEach((p) => {
        add(lang, p.before);
        add(lang, p.after);
        if (p.word) {
          add(lang, p.word);
          add(lang, fill(L.storyTogether, { word: p.word }));
        }
      });
    }
  }
}
// Spoken from Settings
add('EN', 'Hi! I am LORO, your speech buddy!');
add('TL', 'Kumusta! Ako si LORO, ang iyong kaibigan sa pagsasalita!');

const all = [...lines.values()].filter((l) => LANGS.includes(l.lang));
const chars = all.reduce((n, l) => n + l.text.length, 0);
console.log(`${all.length} lines, ${chars} characters (≈ ${Math.ceil(chars / 2)} credits on half-price models)`);
if (dryRun) process.exit(0);

const status = await get('/api/v1/tts/status');
console.log(`voice: ${status.provider} · credits left: ${status.creditsRemaining} · cached: ${status.cachedPhrases}`);

let made = 0;
let cached = 0;
let other = 0;
let failures = 0;
for (const [i, l] of all.entries()) {
  const res = await fetch(`${API}/api/v1/tts/line`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: l.text, lang: l.lang }),
  });
  if (!res.ok) {
    console.log(`  ! ${l.lang} "${l.text}" → HTTP ${res.status}`);
    if (++failures >= 5) {
      console.log('  Too many failures in a row; stopping. Check the backend log ([TTS] lines).');
      break;
    }
    continue;
  }
  failures = 0;
  const r = await res.json();
  if (r.cached && r.provider === 'elevenlabs') cached++;
  else if (r.provider === 'elevenlabs') made++;
  else other++;
  if ((i + 1) % 25 === 0) console.log(`  ${i + 1}/${all.length}…`);
  if (r.provider !== 'elevenlabs' && !r.cached) {
    console.log(`  ElevenLabs budget/reserve reached at line ${i + 1}; stopping so the rest isn't spent on Gemini.`);
    break;
  }
}
console.log(`done: ${made} new, ${cached} already cached, ${other} via another voice`);
