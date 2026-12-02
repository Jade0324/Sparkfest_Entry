/*
 * LORO art kit — shared drawing helpers.
 *
 * All word art is hand-made SVG in one style: soft shapes, a thick rounded ink outline,
 * LORO's palette. It is a *blueprint* set: any picture can be replaced by real artwork
 * later (see docs/ASSETS.md) without touching the screens that use it.
 *
 * Conventions every drawing follows:
 *  - Characters and props draw into a 200×200 box, standing on y≈180.
 *  - A shape that can be coloured in has `data-r="<region>"` and its fill comes from
 *    `c(region, defaultColour)`, so the same drawing works as a picture, a silhouette
 *    and a colouring page.
 *  - Moving parts carry a `p-*` class (p-leg1, p-tail, p-wing…); motions in art.css
 *    animate those parts.
 */

import { INK, SW } from './style';

/** Outlined group: children inherit the ink outline. */
export function Ink({ children, className, width = SW }) {
  return (
    <g className={className} stroke={INK} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round">
      {children}
    </g>
  );
}

/** A friendly eye. `closed` draws a sleepy/happy arc. */
export function Eye({ x, y, r = 6, closed = false, happy = false }) {
  if (closed || happy) {
    const d = happy ? `M${x - r} ${y + 1} q${r} ${-r * 1.3} ${2 * r} 0` : `M${x - r} ${y - 1} q${r} ${r * 1.1} ${2 * r} 0`;
    return <path className="p-eye" d={d} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />;
  }
  return (
    <g className="p-eye" stroke="none">
      <ellipse cx={x} cy={y} rx={r} ry={r * 1.12} fill={INK} />
      <circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.38} fill="#fff" />
    </g>
  );
}

export function Cheek({ x, y, r = 6 }) {
  return <ellipse cx={x} cy={y} rx={r} ry={r * 0.62} fill="#ff8fa3" opacity={0.55} stroke="none" />;
}

/** Small open smile. */
export function Smile({ x, y, w = 10, open = false }) {
  if (open) {
    return (
      <path
        d={`M${x - w / 2} ${y} q${w / 2} ${w * 0.95} ${w} 0 z`}
        fill="#c8384a"
        stroke={INK}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    );
  }
  return <path d={`M${x - w / 2} ${y} q${w / 2} ${w * 0.6} ${w} 0`} fill="none" stroke={INK} strokeWidth={3.2} strokeLinecap="round" />;
}

/** Four-point sparkle, used for "shiny / new / sweet". */
export function Sparkle({ x, y, s = 10, fill = '#ffd84d', className = 'p-spark' }) {
  return (
    <path
      className={className}
      d={`M${x} ${y - s} Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s}Z`}
      fill={fill}
      stroke="none"
    />
  );
}

/** Soft ground shadow under a character. */
export function Shadow({ x = 100, y = 184, rx = 52 }) {
  return <ellipse className="p-shadow" cx={x} cy={y} rx={rx} ry={rx * 0.14} fill={INK} opacity={0.12} stroke="none" />;
}

/** Motion lines behind something fast. */
export function SpeedLines({ x, y, className = 'p-speed' }) {
  return (
    <g className={className} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.35} fill="none">
      <path d={`M${x} ${y} h-26`} />
      <path d={`M${x + 6} ${y + 14} h-34`} />
      <path d={`M${x} ${y + 28} h-22`} />
    </g>
  );
}

/** "Z z z" for sleeping. */
export function Zzz({ x, y }) {
  return (
    <g className="p-zzz" fill="none" stroke="#7b6cf6" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${x} ${y} h12 l-12 13 h12`} />
      <path d={`M${x + 18} ${y - 20} h9 l-9 10 h9`} />
      <path d={`M${x + 32} ${y - 36} h7 l-7 8 h7`} />
    </g>
  );
}

/** Little bubbles rising (fish, water). */
export function Bubbles({ x, y }) {
  return (
    <g className="p-bubbles" fill="#fff" fillOpacity={0.7} stroke="#4aa8ff" strokeWidth={2.5}>
      <circle cx={x} cy={y} r={5} />
      <circle cx={x + 9} cy={y - 16} r={7} />
      <circle cx={x + 2} cy={y - 34} r={4} />
    </g>
  );
}

/** A bendy tube (tail, stem, leg): ink outline with a coloured core. */
export function Tube({ d, w = 12, fill, region, className, style }) {
  return (
    <g className={className} style={style} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={INK} strokeWidth={w + SW * 2} />
      <path d={d} stroke={fill} strokeWidth={w} data-r={region} />
    </g>
  );
}
