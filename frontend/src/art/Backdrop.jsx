import { BACKGROUNDS } from './catalog';

/** A background as its own <svg> element that fills its box. */
export function Backdrop({ name, className = '', style }) {
  const Bg = BACKGROUNDS[name] ?? BACKGROUNDS.meadow;
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className={className} style={style} aria-hidden>
      <Bg />
    </svg>
  );
}
