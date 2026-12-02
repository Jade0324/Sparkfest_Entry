import { useEffect, useId, useState } from 'react';
import { BACKGROUNDS, CHARACTERS, PROPS } from './catalog';
import { natural } from './style';
import { levelSpec } from './registry';
import './art.css';

/** Any drawable by key: a word character or a prop. */
export function Drawing({ k, c = natural, act = false }) {
  const D = CHARACTERS[k] ?? PROPS[k];
  return D ? <D c={c} act={act} /> : null;
}

/** A standalone drawing in its own <svg> (props, stickers, decorations). */
export function Art({ k, size = 96, act = false, motion = 'still', className = '', style }) {
  return (
    <span className={`art m-${motion} inline-block ${className}`} style={{ width: size, height: size, ...style }}>
      <svg viewBox="0 0 200 200" width="100%" height="100%" overflow="visible" aria-hidden>
        <Drawing k={k} act={act} />
      </svg>
    </span>
  );
}

/**
 * A word's picture for a level (0 = the thing, 1 = action, 2 = sentence scene).
 *
 * - `imageUrl`: the user's own art for this level, used instead of the drawing.
 * - `mode`: 'alive' (moves) or 'still'.
 * - `cheer`: a happy bounce (on success).
 * - `fills` + `onRegion`: colouring-page mode.
 */
export default function WordPicture({
  word,
  level = 0,
  imageUrl,
  emoji,
  size = 96,
  mode = 'alive',
  cheer = false,
  fills,
  onRegion,
  className = '',
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [imageUrl]);
  const colouring = Boolean(fills);
  const spec = levelSpec(word, colouring ? 0 : level);
  const motion = mode === 'still' || colouring ? 'still' : spec?.motion ?? 'alive';
  const wrapper = `art m-${motion} ${cheer ? 'art-cheer' : ''} relative inline-block shrink-0 ${className}`;

  // The user's own picture for this level
  if (imageUrl && !failed && !colouring) {
    return (
      <span className={wrapper} style={{ width: size, height: size }}>
        <img src={imageUrl} alt="" onError={() => setFailed(true)} className="a-body a-raster h-full w-full object-contain" draggable={false} />
      </span>
    );
  }

  // No drawing for this word: the emoji
  if (!spec) {
    return (
      <span
        className={`${wrapper} flex items-center justify-center leading-none`}
        style={{ width: size, height: size, fontSize: typeof size === 'number' ? size * 0.72 : 'min(16vw, 4.5rem)' }}
        aria-hidden
      >
        <span className="a-body a-raster">{emoji || '📖'}</span>
      </span>
    );
  }

  const c = colouring ? (r) => fills[r] ?? '#ffffff' : natural;
  const actor = spec.actor ?? { x: 0, y: 0, s: 1 };
  const props = colouring ? [] : spec.props ?? [];
  const Bg = !colouring && spec.bg ? BACKGROUNDS[spec.bg] : null;
  const onClick = onRegion
    ? (e) => {
        const r = e.target.closest?.('[data-r]')?.getAttribute('data-r');
        if (r) onRegion(r);
      }
    : undefined;

  const placed = (p, i) => (
    <g key={`${p.k}${i}`} transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>
      <g className={p.motion ? `prop-${p.motion}` : undefined}>
        <Drawing k={p.k} />
      </g>
    </g>
  );

  return (
    <span className={wrapper} style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 200 200"
        width="100%"
        height="100%"
        overflow="visible"
        onClick={onClick}
        className={onRegion ? 'cursor-pointer' : undefined}
        role={onRegion ? 'img' : undefined}
        aria-hidden={onRegion ? undefined : true}
      >
        <defs>
          <clipPath id={`${uid}clip`}>
            <circle cx="100" cy="100" r="96" />
          </clipPath>
        </defs>
        {Bg && (
          <>
            <g clipPath={`url(#${uid}clip)`}>
              <svg x="0" y="0" width="200" height="200" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
                <Bg />
              </svg>
            </g>
            <circle cx="100" cy="100" r="96" fill="none" stroke="#fff" strokeWidth="6" />
          </>
        )}
        {spec.glow && <circle cx="100" cy="104" r={Bg ? 70 : 84} fill={spec.glow} opacity={Bg ? 0.25 : 0.2} />}
        <g clipPath={Bg ? `url(#${uid}clip)` : undefined}>{props.filter((p) => !p.front).map(placed)}</g>
        <g transform={`translate(${actor.x} ${actor.y}) scale(${actor.s})`}>
          <g className="a-actor">
            <Drawing k={word} c={c} act={!colouring && Boolean(spec.act)} />
          </g>
        </g>
        {props.filter((p) => p.front).map(placed)}
      </svg>
    </span>
  );
}
