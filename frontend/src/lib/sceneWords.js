// Words and sentences for the Make-a-scene playground and colouring.

/** Props a child can place, with their names. Containers can hold things ("in"). */
export const SCENE_PROPS = {
  tree: { EN: 'tree', TL: 'puno', container: true },
  table: { EN: 'table', TL: 'mesa' },
  bush: { EN: 'bush', TL: 'halaman', container: true },
  rock: { EN: 'rock', TL: 'bato' },
  basket: { EN: 'basket', TL: 'basket', container: true },
  nest: { EN: 'nest', TL: 'pugad', container: true },
  pond: { EN: 'pond', TL: 'lawa', container: true },
  bowl: { EN: 'bowl', TL: 'mangkok', container: true },
  cloud: { EN: 'cloud', TL: 'ulap' },
  sun: { EN: 'sun', TL: 'araw' },
  flower: { EN: 'flower', TL: 'bulaklak' },
  bone: { EN: 'bone', TL: 'buto' },
  carrot: { EN: 'carrot', TL: 'karot' },
  star: { EN: 'star', TL: 'bituin' },
  heart: { EN: 'heart', TL: 'puso' },
};

/** Word drawings that can also hold things. */
const CONTAINER_WORDS = new Set(['house', 'car', 'water', 'book']);

export const isContainer = (key) => CONTAINER_WORDS.has(key) || Boolean(SCENE_PROPS[key]?.container);

/** Crayon colour → its name, so LORO can teach colours while the child paints. */
export const COLOUR_NAMES = {
  '#ff5a5f': { EN: 'red', TL: 'pula' },
  '#ff9f1c': { EN: 'orange', TL: 'kahel' },
  '#ffd84d': { EN: 'yellow', TL: 'dilaw' },
  '#62c86f': { EN: 'light green', TL: 'mapusyaw na berde' },
  '#2bb673': { EN: 'green', TL: 'berde' },
  '#4fb3ff': { EN: 'light blue', TL: 'mapusyaw na asul' },
  '#1f7ae0': { EN: 'blue', TL: 'asul' },
  '#8b5cf6': { EN: 'purple', TL: 'lila' },
  '#ff8fa3': { EN: 'pink', TL: 'rosas' },
  '#a0663b': { EN: 'brown', TL: 'kayumanggi' },
  '#9aa3b5': { EN: 'grey', TL: 'abo' },
  '#2b2d5c': { EN: 'black', TL: 'itim' },
  '#ffffff': { EN: 'white', TL: 'puti' },
};

export const colourName = (hex, lang) => COLOUR_NAMES[hex]?.[lang === 'TL' ? 'TL' : 'EN'] ?? '';

/**
 * Where is A compared with B? Items are { x, y, s } in stage percent: x/y = centre,
 * s = width (% of stage width). `ratio` = stage width / height.
 * Returns 'in' | 'on' | 'under' | 'next' | null.
 */
export function relation(a, b, ratio = 0.8) {
  const h = (it) => it.s * ratio; // square items: height in % of stage height
  const top = (it) => it.y - h(it) * 0.4;
  const bottom = (it) => it.y + h(it) * 0.42;
  const dx = Math.abs(a.x - b.x);
  const overlapX = dx < b.s * 0.42;

  if (isContainer(b.k) && a.s < b.s && dx < b.s * 0.3 && a.y > top(b) && a.y < bottom(b)) return 'in';
  if (overlapX && bottom(a) >= top(b) - 10 && bottom(a) <= top(b) + h(b) * 0.4 && a.y < b.y) return 'on';
  if (overlapX && top(a) >= bottom(b) - h(b) * 0.25 && a.y > b.y) return 'under';
  if (Math.abs(a.y - b.y) < (h(a) + h(b)) * 0.35 && dx < (a.s + b.s) * 0.65) return 'next';
  return null;
}

/** The closest item that A has a relation with: { other, rel } or null. */
export function describe(a, items, ratio) {
  let best = null;
  for (const b of items) {
    if (b.id === a.id) continue;
    const rel = relation(a, b, ratio);
    if (!rel) continue;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (!best || d < best.d) best = { other: b, rel, d };
  }
  return best;
}

const EN_REL = { in: 'in', on: 'on', under: 'under', next: 'next to' };
const TL_REL = { in: 'Nasa loob', on: 'Nasa ibabaw', under: 'Nasa ilalim', next: 'Katabi' };

/**
 * "The cat is on the house!" / "Nasa ibabaw ng bahay ang pusa!".
 * `name(key)` gives an item's word; LORO is a name, so it has no "the" (and "si/ni" in Tagalog).
 */
export function sentence(lang, a, rel, b, name) {
  const isLoro = (k) => k === 'loro';
  if (lang === 'TL') {
    const subject = isLoro(a.k) ? 'si LORO' : `ang ${name(a.k)}`;
    const object = isLoro(b.k) ? 'ni LORO' : `ng ${name(b.k)}`;
    return `${TL_REL[rel]} ${object} ${subject}!`;
  }
  const subject = isLoro(a.k) ? 'LORO' : `The ${name(a.k)}`;
  const object = isLoro(b.k) ? 'LORO' : `the ${name(b.k)}`;
  return `${subject} ${a.k === 'grapes' ? 'are' : 'is'} ${EN_REL[rel]} ${object}!`;
}
