// LORO's poses (the original art), by name: idle, hello, wave, talk, listen, think, cheer…
export const LORO_POSES = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/loro/*.webp', { eager: true, import: 'default' })).map(
    ([path, url]) => [path.split('/').pop().replace('.webp', ''), url],
  ),
);
