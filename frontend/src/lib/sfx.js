// LORO's sound effects and background music (files made with ElevenLabs, see scripts/generate-sfx.mjs).

const VOLUME = {
  tap: 0.35, 'mic-on': 0.4, correct: 0.55, 'try-again': 0.4, 'level-up': 0.5, star: 0.5, chest: 0.6,
  sticker: 0.5, page: 0.4, squawk: 0.5, giggle: 0.55, fanfare: 0.55, yawn: 0.5,
};
const MUSIC_VOLUME = 0.16;

const pool = new Map();

/** Plays a sound effect by name (see public/sfx). Never throws. */
export function playSfx(name, volume) {
  try {
    let base = pool.get(name);
    if (!base) {
      base = new Audio(`/sfx/${name}.mp3`);
      base.preload = 'auto';
      pool.set(name, base);
    }
    const a = base.cloneNode();
    a.volume = volume ?? VOLUME[name] ?? 0.5;
    a.play().catch(() => {});
  } catch {
    /* sound is a nice-to-have */
  }
}

/** Warm up the files so the first play is instant. */
export function preloadSfx(names = Object.keys(VOLUME)) {
  names.forEach((n) => {
    if (!pool.has(n)) {
      const a = new Audio(`/sfx/${n}.mp3`);
      a.preload = 'auto';
      pool.set(n, a);
    }
  });
}

// ── Background music: one looping track, faded in and out ──
let music = null;
let fadeTimer = null;
let wanted = false;

function fadeTo(target, done) {
  clearInterval(fadeTimer);
  fadeTimer = setInterval(() => {
    if (!music) return clearInterval(fadeTimer);
    const v = music.volume + (target > music.volume ? 0.02 : -0.02);
    if (Math.abs(target - music.volume) <= 0.02) {
      music.volume = target;
      clearInterval(fadeTimer);
      done?.();
    } else {
      music.volume = Math.max(0, Math.min(1, v));
    }
  }, 60);
}

function retryOnGesture() {
  const go = () => {
    window.removeEventListener('pointerdown', go);
    if (wanted) startMusic();
  };
  window.addEventListener('pointerdown', go, { once: true });
}

export function startMusic() {
  wanted = true;
  if (!music) {
    music = new Audio('/sfx/music-loop.mp3');
    music.loop = true;
    music.volume = 0;
  }
  if (!music.paused) {
    fadeTo(MUSIC_VOLUME);
    return;
  }
  music
    .play()
    .then(() => fadeTo(MUSIC_VOLUME))
    .catch(retryOnGesture); // autoplay blocked until the first tap
}

/** Fades the music out — after a short delay, so moving between two musical screens doesn't dip. */
export function stopMusic() {
  wanted = false;
  setTimeout(() => {
    if (wanted || !music || music.paused) return;
    fadeTo(0, () => !wanted && music?.pause());
  }, 250);
}
