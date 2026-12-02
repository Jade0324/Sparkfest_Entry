// Colour + emoji identity for each topic.
export const TOPIC_STYLE = {
  Animals: { emoji: '🦁', tile: 'bg-leaf', shadow: 'var(--color-leaf-dark)', bar: 'bg-leaf-light' },
  Fruits: { emoji: '🍎', tile: 'bg-coral', shadow: 'var(--color-coral-dark)', bar: 'bg-coral-light' },
  Things: { emoji: '🏀', tile: 'bg-mango', shadow: 'var(--color-mango-dark)', bar: 'bg-mango-light' },
};
const FALLBACK = [
  { emoji: '📚', tile: 'bg-grape', shadow: 'var(--color-grape-dark)', bar: 'bg-grape-light' },
  { emoji: '⭐', tile: 'bg-loro', shadow: 'var(--color-loro-dark)', bar: 'bg-loro-light' },
];

export const topicStyle = (category, i = 0) => TOPIC_STYLE[category] ?? FALLBACK[i % FALLBACK.length];
