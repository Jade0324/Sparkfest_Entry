import { useCallback, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { playSfx, startMusic, stopMusic } from '../lib/sfx';

/** Sound effects that respect the "Sounds" setting. */
export default function useSound() {
  const { settings } = useApp();
  return useCallback((name, volume) => settings.sound && playSfx(name, volume), [settings.sound]);
}

/** Plays the background music while the calling screen is shown (if "Music" is on). */
export function useMusic(active = true) {
  const { settings } = useApp();
  useEffect(() => {
    if (active && settings.music) startMusic();
    else stopMusic();
    return () => stopMusic();
  }, [active, settings.music]);
}
