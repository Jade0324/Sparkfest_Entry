/*
 * Props: the things words interact with in sentences and stories (a bone to eat, a leaf
 * to sit on, a table to put a book on). Same 200×200 box and outline style as characters.
 */
import { INK } from './style';
import { Ink, Shadow, Sparkle, Tube } from './kit';

const o = (x, y) => ({ transformOrigin: `${x}px ${y}px`, transformBox: 'view-box' });

export const Bone = () => (
  <Ink>
    <path fill="#fffaf0" d="M52 92 a18 18 0 1 1 22 -18 h52 a18 18 0 1 1 22 18 a18 18 0 1 1 -22 18 h-52 a18 18 0 1 1 -22 -18 z" transform="translate(0 30)" />
  </Ink>
);

export const Bowl = () => (
  <>
    <Shadow y={176} rx={60} />
    <Ink>
      <ellipse fill="#fff" cx="100" cy="128" rx="58" ry="14" />
      <path fill="#ff8fa3" d="M42 128 Q46 176 100 176 Q154 176 158 128 Q154 142 100 142 Q46 142 42 128 Z" />
    </Ink>
    <ellipse cx="100" cy="128" rx="50" ry="9" fill="#ffffff" stroke="#e8ecf6" strokeWidth="2" />
    <path d="M70 156 h16 M110 158 h20" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
  </>
);

export const Carrot = () => (
  <>
    <Ink>
      <path className="p-leaf" style={o(140, 66)} fill="#2bb673" d="M140 66 C132 40 140 24 150 18 C152 38 150 52 146 64 C156 46 170 40 182 42 C176 56 162 66 148 72 Z" />
      <path fill="#ff8a1c" d="M146 66 C160 76 158 96 146 104 L46 168 C38 172 32 166 36 158 L104 64 C114 54 134 56 146 66 Z" />
    </Ink>
    <path d="M100 92 l14 6 M84 116 l12 6 M66 140 l10 5" stroke="#d4660a" strokeWidth="4" strokeLinecap="round" />
  </>
);

export const Tree = () => (
  <>
    <Shadow rx={60} y={186} />
    <Ink>
      <path fill="#a0663b" d="M88 186 C92 160 92 130 86 104 H114 C108 130 108 160 112 186 Z" />
      <g className="p-sway" style={o(100, 120)}>
        <circle fill="#3dbb6c" cx="64" cy="84" r="34" />
        <circle fill="#3dbb6c" cx="136" cy="84" r="34" />
        <circle fill="#3dbb6c" cx="100" cy="56" r="42" />
        <circle fill="#3dbb6c" cx="100" cy="100" r="34" stroke="none" />
      </g>
    </Ink>
    <g className="p-sway" style={o(100, 120)}>
      <circle cx="80" cy="50" r="10" fill="#fff" opacity=".25" />
      <circle cx="70" cy="90" r="5" fill="#ff5a5f" stroke={INK} strokeWidth="2.5" />
      <circle cx="132" cy="70" r="5" fill="#ff5a5f" stroke={INK} strokeWidth="2.5" />
      <circle cx="112" cy="36" r="5" fill="#ff5a5f" stroke={INK} strokeWidth="2.5" />
    </g>
  </>
);

export const LilyPad = () => (
  <Ink>
    <path fill="#3dbb6c" d="M100 150 L100 126 L116 128 C190 132 182 176 100 178 C18 176 14 132 84 128 Z" />
    <path d="M100 152 C80 158 62 160 46 156 M100 152 C120 158 140 160 156 156" fill="none" stroke="#2a9a54" strokeWidth="3" />
  </Ink>
);

export const Table = () => (
  <>
    <Shadow rx={80} y={188} />
    <Ink>
      <rect fill="#c58a52" x="38" y="122" width="14" height="64" rx="5" />
      <rect fill="#c58a52" x="148" y="122" width="14" height="64" rx="5" />
      <rect fill="#e0a868" x="18" y="108" width="164" height="20" rx="8" />
    </Ink>
    <path d="M30 116 h60" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".4" />
  </>
);

export const Basket = () => (
  <>
    <Shadow rx={74} y={184} />
    <Ink>
      <path fill="none" stroke={INK} strokeWidth="14" d="M46 112 C46 40 154 40 154 112" />
      <path fill="none" stroke="#e0a868" strokeWidth="6" d="M46 112 C46 40 154 40 154 112" />
      <path fill="#d99654" d="M26 108 H174 L156 182 H44 Z" />
    </Ink>
    <path d="M40 132 H160 M46 156 H154 M70 108 L74 182 M100 108 V182 M130 108 L126 182" stroke="#a8682e" strokeWidth="3.5" />
  </>
);

export const Bush = () => (
  <>
    <Ink>
      <path fill="#36b065" d="M18 180 C6 150 30 126 52 134 C54 104 94 96 106 120 C118 96 160 100 160 132 C186 128 198 160 182 180 Z" />
    </Ink>
    <circle cx="62" cy="150" r="5" fill="#ff8fa3" stroke={INK} strokeWidth="2.5" />
    <circle cx="120" cy="140" r="5" fill="#ffc93c" stroke={INK} strokeWidth="2.5" />
    <circle cx="156" cy="162" r="5" fill="#ff8fa3" stroke={INK} strokeWidth="2.5" />
  </>
);

export const Sun = () => (
  <g className="p-spin-slow" style={o(100, 100)}>
    <g stroke="#ffb800" strokeWidth="8" strokeLinecap="round">
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return <path key={i} d={`M${100 + Math.cos(a) * 60} ${100 + Math.sin(a) * 60} L${100 + Math.cos(a) * 80} ${100 + Math.sin(a) * 80}`} />;
      })}
    </g>
    <Ink>
      <circle fill="#ffd84d" cx="100" cy="100" r="46" />
    </Ink>
  </g>
);

export const Cloud = () => (
  <Ink>
    <path fill="#fff" d="M40 140 C18 140 18 108 42 106 C40 78 78 70 90 92 C100 66 146 70 146 102 C176 98 182 140 156 140 Z" />
  </Ink>
);

export const Nest = () => (
  <Ink>
    <path fill="#b07a45" d="M24 120 Q100 108 176 120 Q170 176 100 178 Q30 176 24 120 Z" />
    <path d="M34 134 Q100 150 166 134 M40 152 Q100 166 160 152" fill="none" stroke="#8a5a32" strokeWidth="4" />
  </Ink>
);

export const Flower = () => (
  <>
    <Tube d="M100 190 V110" w={6} fill="#2bb673" />
    <Ink>
      <path fill="#2bb673" d="M100 160 C80 150 70 156 66 164 C80 170 92 168 100 160 Z" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} fill="#ff8fa3" cx="100" cy="78" rx="14" ry="22" transform={`rotate(${a} 100 100)`} />
      ))}
      <circle fill="#ffc93c" cx="100" cy="100" r="15" />
    </Ink>
  </>
);

export const Rock = () => (
  <Ink>
    <path fill="#b8bfd6" d="M30 180 C22 150 48 120 84 118 C112 100 160 116 170 148 C178 166 172 180 160 180 Z" />
  </Ink>
);

export const Dumbbell = () => (
  <Ink>
    <rect fill="#9aa3b5" x="50" y="134" width="100" height="12" rx="6" />
    <rect fill="#ff5a5f" x="28" y="112" width="26" height="56" rx="8" />
    <rect fill="#ff5a5f" x="146" y="112" width="26" height="56" rx="8" />
  </Ink>
);

export const Heart = () => (
  <Ink>
    <path fill="#ff5a7a" d="M100 170 C40 130 30 90 54 70 C74 54 94 64 100 80 C106 64 126 54 146 70 C170 90 160 130 100 170 Z" />
  </Ink>
);

export const Star = () => (
  <>
    <Ink>
      <path fill="#ffc93c" d="M100 30 L120 76 L170 80 L132 112 L144 162 L100 136 L56 162 L68 112 L30 80 L80 76 Z" />
    </Ink>
    <Sparkle x={150} y={40} s={10} fill="#fff" />
  </>
);

export const Pond = () => (
  <Ink>
    <ellipse fill="#4fb3ff" cx="100" cy="150" rx="90" ry="34" />
    <path className="p-wave" style={o(100, 150)} d="M40 150 q12 -8 24 0 t24 0 M110 160 q12 -8 24 0 t24 0" fill="none" stroke="#fff" strokeWidth="4" opacity=".7" />
  </Ink>
);

