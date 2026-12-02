import { Drawing } from './WordPicture';
import { Sparkle } from './kit';

/**
 * A topic island on the adventure map, with the island's words living on it.
 * Mastered words get a little star. `words` = [{ key, found }].
 */
export default function Island({ words = [], done = false, className = '' }) {
  const shown = words.slice(0, 5);
  const gap = 210 / Math.max(shown.length, 1);
  return (
    <svg viewBox="0 0 300 132" className={`art m-alive block w-full ${className}`} aria-hidden>
      <ellipse cx="150" cy="116" rx="146" ry="14" fill="#fff" opacity=".35" />
      <path d="M8 112 C18 84 70 74 150 74 C230 74 282 84 292 112 C260 124 40 124 8 112 Z" fill="#f6e3a8" stroke="#d9bf73" strokeWidth="4" />
      <path d="M30 96 C46 78 92 70 150 70 C208 70 254 78 270 96 C230 104 70 104 30 96 Z" fill="#74cf7f" />
      <g transform="translate(4 8) scale(0.46)">
        <Drawing k="tree" />
      </g>
      {done && (
        <g>
          <path d="M268 92 V40" stroke="#8a5a32" strokeWidth="4" strokeLinecap="round" />
          <path className="p-sway" style={{ transformOrigin: '268px 42px', transformBox: 'view-box' }} d="M268 42 L294 50 L268 60 Z" fill="#ff5a5f" stroke="#2b2d5c" strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}
      {shown.map((w, i) => (
        <g key={w.key} transform={`translate(${78 + i * gap - (shown.length === 1 ? -50 : 0)} ${38}) scale(0.3)`}>
          <Drawing k={w.key} />
          {w.found && <Sparkle x={170} y={30} s={26} className="p-spark" />}
        </g>
      ))}
    </svg>
  );
}
