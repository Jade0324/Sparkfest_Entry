// Profile avatars: a friendly animal on a bright tile.
export const AVATARS = {
  parrot: { emoji: '🦜', bg: 'bg-loro-light', ring: 'ring-loro' },
  fox: { emoji: '🦊', bg: 'bg-mango-light', ring: 'ring-mango' },
  panda: { emoji: '🐼', bg: 'bg-cloud', ring: 'ring-ink' },
  lion: { emoji: '🦁', bg: 'bg-sun-light', ring: 'ring-sun' },
  frog: { emoji: '🐸', bg: 'bg-leaf-light', ring: 'ring-leaf' },
  bunny: { emoji: '🐰', bg: 'bg-coral-light', ring: 'ring-coral' },
  cat: { emoji: '🐱', bg: 'bg-sun-light', ring: 'ring-sun' },
  unicorn: { emoji: '🦄', bg: 'bg-grape-light', ring: 'ring-grape' },
  tiger: { emoji: '🐯', bg: 'bg-mango-light', ring: 'ring-mango' },
  koala: { emoji: '🐨', bg: 'bg-cloud', ring: 'ring-ink' },
  octopus: { emoji: '🐙', bg: 'bg-coral-light', ring: 'ring-coral' },
  chick: { emoji: '🐥', bg: 'bg-sun-light', ring: 'ring-sun' },
};

export const AVATAR_KEYS = Object.keys(AVATARS);

export const avatarFor = (key) => AVATARS[key] ?? AVATARS.parrot;
