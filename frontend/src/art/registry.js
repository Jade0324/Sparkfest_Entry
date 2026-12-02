/*
 * What each word's picture shows at each level, so the picture explains the sentence:
 *   level 1 — the thing itself ("Dog")
 *   level 2 — the thing doing / being something ("Dog is running")
 *   level 3 — the full sentence as a little scene ("The dog is eating a bone")
 *
 * Layout units are the 200×200 picture box. `actor` / prop `x,y` is the top-left corner
 * and `s` the scale of that item's own 200×200 drawing.
 * `motion` names a CSS motion in art.css; `act` draws the character's action pose.
 */

const A = (x, y, s) => ({ x, y, s });
const prop = (k, x, y, s, front = false, motion = null) => ({ k, x, y, s, front, motion });

const IDLE = { motion: 'alive' };

export const WORD_LEVELS = {
  dog: [
    IDLE,
    { bg: 'meadow', act: true, motion: 'run', actor: A(14, 30, 0.8) },
    { bg: 'meadow', motion: 'chew', actor: A(0, 34, 0.74), props: [prop('bone', 96, 66, 0.42, true)] },
  ],
  cat: [
    IDLE,
    { bg: 'room', act: true, motion: 'sleep', actor: A(22, 34, 0.76) },
    { bg: 'room', motion: 'chew', actor: A(6, 30, 0.72), props: [prop('bowl', 104, 100, 0.48, true)] },
  ],
  rabbit: [
    IDLE,
    { bg: 'meadow', motion: 'hop', actor: A(26, 30, 0.74) },
    { bg: 'meadow', motion: 'chew', actor: A(6, 32, 0.74), props: [prop('carrot', 100, 104, 0.48, true)] },
  ],
  bird: [
    IDLE,
    { bg: 'sky', act: true, motion: 'fly', actor: A(28, 26, 0.72) },
    { bg: 'meadow', motion: 'alive', actor: A(72, 26, 0.36), props: [prop('tree', 14, 14, 0.86)] },
  ],
  fish: [
    { motion: 'swim' },
    { bg: 'sea', motion: 'swim', actor: A(22, 34, 0.76) },
    { bg: 'pond', motion: 'swim', actor: A(40, 98, 0.46), props: [prop('lilypad', 4, 72, 0.42)] },
  ],
  lion: [
    IDLE,
    { bg: 'savanna', act: true, motion: 'roar', actor: A(20, 30, 0.8) },
    { bg: 'savanna', motion: 'flex', actor: A(24, 44, 0.76), props: [prop('dumbbell', 46, -22, 0.54, true, 'lift')] },
  ],
  frog: [
    IDLE,
    { bg: 'pond', motion: 'jump', actor: A(30, 40, 0.7) },
    { bg: 'pond', motion: 'alive', actor: A(46, 64, 0.54), props: [prop('lilypad', 24, 46, 0.76)] },
  ],
  apple: [
    IDLE,
    { glow: '#ff4b4b', act: true, motion: 'shine', actor: A(26, 26, 0.74) },
    { bg: 'meadow', act: true, motion: 'shine', actor: A(24, 34, 0.7), props: [prop('heart', 132, 34, 0.26)] },
  ],
  banana: [
    IDLE,
    { glow: '#ffd84d', act: true, motion: 'shine', actor: A(24, 26, 0.76) },
    { bg: 'jungle', act: true, motion: 'shine', actor: A(24, 34, 0.72), props: [prop('heart', 134, 30, 0.26)] },
  ],
  mango: [
    IDLE,
    { glow: '#ffb21e', motion: 'shine', actor: A(24, 26, 0.76) },
    { bg: 'beach', act: true, motion: 'shine', actor: A(24, 34, 0.72) },
  ],
  orange: [
    IDLE,
    { glow: '#ff9a1f', motion: 'shine', actor: A(24, 26, 0.76) },
    { bg: 'room', act: true, motion: 'shine', actor: A(12, 30, 0.74) },
  ],
  grapes: [
    IDLE,
    { glow: '#8b5cf6', act: true, motion: 'shine', actor: A(24, 26, 0.76) },
    { bg: 'room', motion: 'shine', actor: A(64, 64, 0.36), props: [prop('table', 6, 26, 0.94)] },
  ],
  ball: [
    { motion: 'bounce' },
    { bg: 'meadow', motion: 'bounce', actor: A(12, 14, 0.9) },
    { glow: '#3d8bff', motion: 'bounce', actor: A(26, 26, 0.74) },
  ],
  water: [
    IDLE,
    { glow: '#7fc8ff', act: true, motion: 'shine', actor: A(26, 26, 0.74) },
    { bg: 'room', act: true, motion: 'shine', actor: A(30, 34, 0.7) },
  ],
  house: [
    IDLE,
    { bg: 'meadow', motion: 'alive', actor: A(6, 16, 0.86), props: [prop('flower', 150, 134, 0.22, true)] },
    { glow: '#6fb3ff', bg: 'meadow', motion: 'alive', actor: A(24, 30, 0.76) },
  ],
  car: [
    IDLE,
    { bg: 'meadow', act: true, motion: 'drive', actor: A(14, 40, 0.8) },
    { glow: '#ff5a5f', motion: 'drive', actor: A(20, 36, 0.8) },
  ],
  book: [
    { motion: 'flip' },
    { glow: '#8b5cf6', act: true, motion: 'flip', actor: A(22, 28, 0.78) },
    { bg: 'room', motion: 'flip', actor: A(48, 38, 0.52), props: [prop('table', 6, 26, 0.94)] },
  ],
};

/** The art key for an exercise / dictionary entry / story page (English word, lower case). */
export function artKey(item) {
  const w = typeof item === 'string' ? item : item?.targetWord;
  const key = w?.trim().toLowerCase();
  return key && WORD_LEVELS[key] ? key : null;
}

export const hasArt = (key) => Boolean(key && WORD_LEVELS[key]);

/** Level spec, 0-based level. */
export function levelSpec(key, level = 0) {
  const levels = WORD_LEVELS[key];
  if (!levels) return null;
  return levels[Math.max(0, Math.min(levels.length - 1, level))];
}

/**
 * Picks the user's own raster art for a level when there is real art for that level.
 * A level that just repeats the previous level's image (bird3 = bird1) counts as missing,
 * so the drawn scene — which shows the sentence — is used instead.
 */
export function rasterFor(levels, index) {
  const url = levels?.[index]?.imageUrl;
  if (!url) return null;
  for (let i = 0; i < index; i++) {
    if (levels[i]?.imageUrl === url) return null;
  }
  return url;
}
