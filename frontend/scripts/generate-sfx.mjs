// Generates LORO's sound effects with the ElevenLabs Sound Effects API into public/sfx/.
// Existing files are skipped, so re-running only fills gaps.
//
//   ELEVENLABS_API_KEY=... node scripts/generate-sfx.mjs
//   node scripts/generate-sfx.mjs --key-file ../elevenlabs.key [--force name]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SFX = {
  tap: ['soft bubbly pop, a gentle UI tap sound for a children\'s app', 0.5],
  'mic-on': ['two soft ascending xylophone notes, gentle and bright', 0.6],
  correct: ['bright magical sparkle chime, happy success sound for a kids learning game', 1.2],
  'try-again': ['two gentle descending marimba notes, soft, playful and friendly', 0.8],
  'level-up': ['quick upward whoosh with twinkling sparkles, level up in a kids game', 1.2],
  star: ['twinkling star pop with a tiny chime', 0.8],
  chest: ['wooden treasure chest creaks open with a magical sparkle and coins jingling', 2.2],
  sticker: ['playful sticker peel and slap onto paper', 0.7],
  page: ['a single soft paper page flip swish', 0.8],
  squawk: ['a cheerful friendly cartoon parrot squawk, short, for a kids app', 1.0],
  giggle: ['a cute cartoon parrot giggling happily', 1.3],
  fanfare: ['short cheerful celebration fanfare with xylophone, trumpets and a drum roll, for children', 3.0],
  // Background music (seamless loop)
  'music-loop': ['gentle happy background music loop for a children learning app: soft ukulele, light xylophone and shakers, calm and cheerful, no vocals', 20, true],
  yawn: ['soft slow descending slide whistle, sleepy and gentle like a lullaby', 1.6],
};

const args = process.argv.slice(2);
const keyFile = args.includes('--key-file') ? args[args.indexOf('--key-file') + 1] : null;
const force = args.includes('--force') ? args[args.indexOf('--force') + 1] : null;
const key = (process.env.ELEVENLABS_API_KEY || (keyFile ? readFileSync(keyFile, 'utf8') : '')).trim();
if (!key) {
  console.error('Set ELEVENLABS_API_KEY or pass --key-file <path>');
  process.exit(1);
}

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sfx');
mkdirSync(out, { recursive: true });

for (const [name, [text, seconds, loop]] of Object.entries(SFX)) {
  const file = join(out, `${name}.mp3`);
  if (existsSync(file) && force !== name) {
    console.log(`skip  ${name}`);
    continue;
  }
  const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_64', {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, duration_seconds: seconds, prompt_influence: loop ? 0.5 : 0.6, ...(loop ? { loop: true } : {}) }),
  });
  if (!res.ok) {
    console.error(`fail  ${name}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    continue;
  }
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  console.log(`made  ${name}`);
}
