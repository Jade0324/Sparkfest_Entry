/*
 * Backgrounds: soft, outline-free scenery (320×200) so the outlined characters pop.
 * Rendered with preserveAspectRatio "slice", so they fill any box.
 */
import { useId } from 'react';

function useIds(...names) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, '');
  return Object.fromEntries(names.map((n) => [n, `${base}${n}`]));
}

function Sky({ id, top, bottom }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill={`url(#${id})`} />
    </>
  );
}

const Puff = ({ x, y, s = 1, className = 'p-cloud', opacity = 0.95 }) => (
  <g className={className} transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" opacity={opacity}>
    <ellipse cx="0" cy="0" rx="26" ry="11" />
    <circle cx="-8" cy="-7" r="11" />
    <circle cx="8" cy="-9" r="13" />
  </g>
);

const Bloom = ({ x, y, c = '#ff8fa3' }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="3.4" cx="-3" fill={c} />
    <circle r="3.4" cx="3" fill={c} />
    <circle r="3.4" cy="-3" fill={c} />
    <circle r="3.4" cy="3" fill={c} />
    <circle r="2.4" fill="#ffd84d" />
  </g>
);

export function Meadow() {
  const id = useIds('sky');
  return (
    <>
      <Sky id={id.sky} top="#bfe4ff" bottom="#eef8ff" />
      <circle cx="270" cy="38" r="22" fill="#ffe27a" />
      <circle cx="270" cy="38" r="32" fill="#ffe27a" opacity=".3" />
      <Puff x={70} y={40} />
      <Puff x={190} y={28} s={0.8} className="p-cloud2" />
      <path d="M0 132 C60 100 120 110 180 128 C230 112 280 104 320 118 V200 H0 Z" fill="#a8e3a0" />
      <path d="M0 158 C70 136 150 140 210 154 C260 146 300 140 320 146 V200 H0 Z" fill="#74cf7f" />
      <Bloom x={30} y={176} />
      <Bloom x={96} y={186} c="#ffd84d" />
      <Bloom x={250} y={178} />
      <Bloom x={292} y={190} c="#b49cff" />
    </>
  );
}

export function Beach() {
  const id = useIds('sky');
  return (
    <>
      <Sky id={id.sky} top="#aee3ff" bottom="#e8f8ff" />
      <circle cx="56" cy="40" r="20" fill="#ffe27a" />
      <Puff x={210} y={36} />
      <rect y="104" width="320" height="50" fill="#5ec4f2" />
      <path className="p-wave" d="M-20 108 q15 -7 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="#fff" strokeWidth="3" opacity=".7" />
      <path d="M0 148 C80 136 200 134 320 146 V200 H0 Z" fill="#ffe2a8" />
      <path d="M262 150 C266 120 262 96 252 74" stroke="#a0663b" strokeWidth="9" fill="none" strokeLinecap="round" />
      <g className="p-sway" style={{ transformOrigin: '252px 74px', transformBox: 'view-box' }} fill="#3dbb6c">
        <path d="M252 74 C232 62 214 68 204 82 C222 74 238 76 252 74 Z" />
        <path d="M252 74 C270 58 292 62 300 76 C284 70 268 72 252 74 Z" />
        <path d="M252 74 C246 52 254 40 268 36 C262 50 258 62 252 74 Z" />
        <path d="M252 74 C236 82 230 96 232 108 C240 94 246 84 252 74 Z" />
      </g>
      <path d="M60 176 q8 -12 16 0 z" fill="#ff8fa3" />
      <circle cx="140" cy="182" r="5" fill="#fff4dc" />
      <path d="M200 160 l6 -10 l6 10 z" fill="#ffb3c1" />
    </>
  );
}

export function Jungle() {
  const id = useIds('sky');
  const leaf = (x, y, r, c, s = 1) => (
    <path key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} d="M0 0 C20 -30 60 -30 80 0 C60 30 20 30 0 0 Z" fill={c} />
  );
  return (
    <>
      <Sky id={id.sky} top="#d6f5d6" bottom="#f1fbe9" />
      <rect y="150" width="320" height="50" fill="#9bdc8a" />
      <path d="M40 0 C44 40 34 70 40 110" stroke="#5aa85a" strokeWidth="4" fill="none" className="p-sway" style={{ transformOrigin: '40px 0px', transformBox: 'view-box' }} />
      <path d="M280 0 C276 30 286 60 280 90" stroke="#5aa85a" strokeWidth="4" fill="none" className="p-sway" style={{ transformOrigin: '280px 0px', transformBox: 'view-box' }} />
      {leaf(-20, 30, 20, '#3a9e55', 1.1)}
      {leaf(-10, 120, -20, '#2f8a48', 1.2)}
      {leaf(340, 50, 160, '#3a9e55', 1.1)}
      {leaf(330, 150, 200, '#2f8a48', 1.2)}
      {leaf(100, -8, 70, '#56b86a', 0.8)}
      {leaf(220, -8, 110, '#56b86a', 0.8)}
      <circle cx="70" cy="140" r="7" fill="#ff5a7a" />
      <circle cx="250" cy="120" r="7" fill="#ffc93c" />
      <g className="p-flutter" style={{ transformOrigin: '200px 60px', transformBox: 'view-box' }}>
        <path d="M200 60 c-10 -12 -20 -4 -14 6 c-8 4 -2 14 14 -6 c10 -12 20 -4 14 6 c8 4 2 14 -14 -6 z" fill="#8b5cf6" />
      </g>
    </>
  );
}

export function Space() {
  const id = useIds('sky');
  const stars = [[20, 30], [60, 80], [110, 20], [150, 60], [200, 30], [240, 90], [290, 40], [30, 150], [130, 140], [270, 160], [180, 170], [90, 110]];
  return (
    <>
      <Sky id={id.sky} top="#2c2366" bottom="#5b4bb5" />
      {stars.map(([x, y], i) => (
        <circle key={i} className={i % 2 ? 'p-twinkle' : 'p-twinkle2'} cx={x} cy={y} r={i % 3 ? 1.8 : 2.8} fill="#fff" />
      ))}
      <circle cx="250" cy="56" r="22" fill="#ff9fb5" />
      <ellipse cx="250" cy="56" rx="38" ry="8" fill="none" stroke="#ffd84d" strokeWidth="4" transform="rotate(-18 250 56)" />
      <circle cx="56" cy="60" r="12" fill="#8fd3ff" />
      <path d="M0 176 C80 160 240 160 320 176 V200 H0 Z" fill="#c9b8ff" />
      <circle cx="80" cy="186" r="6" fill="#ab97f2" />
      <circle cx="220" cy="182" r="9" fill="#ab97f2" />
    </>
  );
}

export function Rainbow() {
  const id = useIds('sky');
  const colours = ['#ff8a8a', '#ffc36b', '#ffe57a', '#8fe0a0', '#8cc8ff', '#c3a6ff'];
  return (
    <>
      <Sky id={id.sky} top="#ffe3ef" bottom="#e2f6ff" />
      {colours.map((c, i) => (
        <path key={c} d={`M${40 + i * 10} 170 A${120 - i * 10} ${120 - i * 10} 0 0 1 ${280 - i * 10} 170`} fill="none" stroke={c} strokeWidth="10" />
      ))}
      <Puff x={48} y={168} s={1.4} className="" />
      <Puff x={274} y={168} s={1.4} className="" />
      <path d="M0 180 C80 168 240 168 320 180 V200 H0 Z" fill="#fff" />
    </>
  );
}

export function Savanna() {
  const id = useIds('sky');
  return (
    <>
      <Sky id={id.sky} top="#ffd9a0" bottom="#fff4dc" />
      <circle cx="90" cy="110" r="34" fill="#ffb347" opacity=".9" />
      <path d="M0 128 C80 118 220 120 320 126 V200 H0 Z" fill="#f2cf6b" />
      <path d="M0 160 C90 150 220 152 320 158 V200 H0 Z" fill="#e8b84a" />
      <path d="M250 128 V98" stroke="#8a5a32" strokeWidth="6" />
      <ellipse cx="250" cy="92" rx="40" ry="10" fill="#7aa85a" />
      <path d="M20 160 l4 -12 l4 12 M60 170 l4 -12 l4 12 M290 172 l4 -12 l4 12" stroke="#c99a2e" strokeWidth="3" fill="none" />
    </>
  );
}

export function SkyBg() {
  const id = useIds('sky');
  return (
    <>
      <Sky id={id.sky} top="#9fd8ff" bottom="#e6f6ff" />
      <Puff x={60} y={60} s={1.2} />
      <Puff x={250} y={44} className="p-cloud2" />
      <Puff x={170} y={160} s={1.4} />
      <Puff x={30} y={170} s={0.9} className="p-cloud2" />
    </>
  );
}

export function Sea() {
  const id = useIds('sky');
  const weed = (x, h, c) => (
    <path key={x} className="p-sway" style={{ transformOrigin: `${x}px 200px`, transformBox: 'view-box' }} d={`M${x} 200 C${x - 10} ${200 - h / 2} ${x + 10} ${200 - h / 2} ${x} ${200 - h}`} stroke={c} strokeWidth="8" fill="none" strokeLinecap="round" />
  );
  return (
    <>
      <Sky id={id.sky} top="#7fd0ff" bottom="#2f86d6" />
      <path d="M60 0 L110 0 L40 200 L0 200 Z M200 0 L240 0 L210 200 L160 200 Z" fill="#fff" opacity=".1" />
      <path d="M0 184 C80 176 240 176 320 184 V200 H0 Z" fill="#ffe2a8" />
      {weed(24, 70, '#2bb673')}
      {weed(40, 46, '#3dcf84')}
      {weed(290, 80, '#2bb673')}
      {weed(274, 50, '#3dcf84')}
      <circle className="p-bubbles" cx="260" cy="120" r="4" fill="#fff" opacity=".6" />
      <circle className="p-bubbles" cx="60" cy="90" r="3" fill="#fff" opacity=".6" />
    </>
  );
}

export function Room() {
  return (
    <>
      <rect width="320" height="200" fill="#fff1dc" />
      {Array.from({ length: 24 }, (_, i) => (
        <circle key={i} cx={20 + (i % 8) * 40} cy={20 + Math.floor(i / 8) * 40 + (i % 2) * 10} r="3" fill="#ffd3a1" />
      ))}
      <rect x="208" y="26" width="76" height="66" rx="8" fill="#bfe6ff" stroke="#e0a868" strokeWidth="7" />
      <path d="M246 26 V92 M208 59 H284" stroke="#e0a868" strokeWidth="5" />
      <circle cx="226" cy="44" r="8" fill="#ffe27a" />
      <rect y="140" width="320" height="60" fill="#e8c49a" />
      <path d="M0 140 H320" stroke="#d4a874" strokeWidth="4" />
      <ellipse cx="160" cy="180" rx="110" ry="14" fill="#ff8fa3" opacity=".45" />
    </>
  );
}

export function Night() {
  const id = useIds('sky');
  return (
    <>
      <Sky id={id.sky} top="#1f2a66" bottom="#4b5bb0" />
      {[[30, 30], [80, 70], [140, 24], [190, 60], [300, 90], [120, 100], [40, 110]].map(([x, y], i) => (
        <circle key={i} className={i % 2 ? 'p-twinkle' : 'p-twinkle2'} cx={x} cy={y} r="2.2" fill="#fff" />
      ))}
      <circle cx="262" cy="44" r="22" fill="#fff4c2" />
      <circle cx="272" cy="38" r="20" fill="#2a3577" />
      <path d="M0 150 C70 130 150 136 210 150 C260 140 300 138 320 142 V200 H0 Z" fill="#2f4a7a" />
      <path d="M0 172 C90 160 220 162 320 170 V200 H0 Z" fill="#253c66" />
    </>
  );
}

export function PondBg() {
  const id = useIds('sky');
  return (
    <>
      <Sky id={id.sky} top="#bfe4ff" bottom="#eef8ff" />
      <Puff x={240} y={36} />
      <path d="M0 108 C80 96 240 96 320 108 V200 H0 Z" fill="#74cf7f" />
      <ellipse cx="160" cy="160" rx="150" ry="36" fill="#4fb3ff" />
      <path className="p-wave" d="M60 156 q10 -6 20 0 t20 0 M200 168 q10 -6 20 0 t20 0" fill="none" stroke="#fff" strokeWidth="3" opacity=".7" />
      <path d="M20 120 v-30 M28 122 v-38 M290 120 v-34" stroke="#2b9a54" strokeWidth="4" />
      <ellipse cx="28" cy="80" rx="4" ry="10" fill="#8a5a32" />
    </>
  );
}
