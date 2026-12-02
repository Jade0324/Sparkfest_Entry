// LORO's nest scenes: backgrounds for practice and stories, unlocked with stars.
export const THEMES = [
  { key: 'meadow', stars: 0, emoji: '🌼', decor: ['🌼', '☁️', '🌷'], bg: 'linear-gradient(180deg,#dff1ff 0%,#f3fbff 55%,#e3f7e6 100%)' },
  { key: 'beach', stars: 15, emoji: '🏖️', decor: ['🐚', '🌴', '⛵'], bg: 'linear-gradient(180deg,#bfe9ff 0%,#e8f8ff 50%,#ffefc8 100%)' },
  { key: 'jungle', stars: 40, emoji: '🌴', decor: ['🍃', '🦋', '🌺'], bg: 'linear-gradient(180deg,#d6f5d6 0%,#eefbe9 50%,#cdeccd 100%)' },
  { key: 'space', stars: 80, emoji: '🚀', decor: ['⭐', '🪐', '✨'], bg: 'linear-gradient(180deg,#d9d4ff 0%,#efeaff 55%,#e2dcff 100%)' },
  { key: 'rainbow', stars: 150, emoji: '🌈', decor: ['🌈', '☁️', '💖'], bg: 'linear-gradient(180deg,#ffe0ec 0%,#fff6d9 40%,#dff6ff 100%)' },
];

export const themeFor = (key) => THEMES.find((t) => t.key === key) ?? THEMES[0];

export const unlockedThemes = (stars) => THEMES.filter((t) => stars >= t.stars);
