/*
 * The 17 word characters. Each takes { c, act }:
 *   c(region, colour) → fill (see kit.jsx), act → true draws the level-2 action pose
 *   (sleeping eyes, roaring mouth, flapping wings…).
 * The outer <g class="a-body"> is what whole-body motions move.
 */
import { INK } from './style';
import { Bubbles, Cheek, Eye, Ink, Shadow, Sparkle, SpeedLines, Tube, Zzz } from './kit';

const o = (x, y) => ({ transformOrigin: `${x}px ${y}px`, transformBox: 'view-box' });

export function Dog({ c, act }) {
  const body = c('body', '#d9a066');
  const dark = c('body', '#b98250');
  return (
    <>
      <Shadow />
      <g className="a-body">
        {act && <SpeedLines x={30} y={112} />}
        <Ink>
          <path className="p-tail" style={o(54, 112)} data-r="body" fill={body} d="M56 116 C38 112 28 94 34 74 C44 80 46 98 62 104 Z" />
          <rect className="p-leg2" style={o(78, 136)} data-r="body" fill={dark} x="70" y="130" width="16" height="46" rx="8" />
          <rect className="p-leg1" style={o(136, 136)} data-r="body" fill={dark} x="128" y="130" width="16" height="46" rx="8" />
          <ellipse data-r="body" fill={body} cx="104" cy="118" rx="55" ry="34" />
          <ellipse data-r="patch" fill={c('patch', '#8a5a32')} cx="88" cy="104" rx="18" ry="12" stroke="none" />
          <rect className="p-leg1" style={o(91, 138)} data-r="body" fill={body} x="83" y="132" width="17" height="46" rx="8.5" />
          <rect className="p-leg2" style={o(149, 138)} data-r="body" fill={body} x="141" y="132" width="17" height="46" rx="8.5" />
          <g className="p-head" style={o(150, 100)}>
            <circle data-r="body" fill={body} cx="150" cy="80" r="36" />
            <ellipse data-r="snout" fill={c('snout', '#f6dfbf')} cx="174" cy="95" rx="21" ry="15" />
            <path className="p-ear" style={o(134, 58)} data-r="ear" fill={c('ear', '#8a5a32')} d="M128 56 C110 64 110 98 124 110 C138 104 142 82 140 60 Z" />
          </g>
        </Ink>
        <g className="p-head" style={o(150, 100)}>
          <ellipse cx="190" cy="88" rx="7.5" ry="6" fill={INK} />
          <Eye x={156} y={74} r={6} />
          <Eye x={176} y={70} r={5.5} />
          <Cheek x={160} y={93} />
          {act ? (
            <path d="M178 106 q2 16 10 12 q4 -4 0 -12 z" fill="#ff7b8f" stroke={INK} strokeWidth="3" />
          ) : null}
          <path d="M172 104 q8 7 16 0" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        </g>
        <Ink width={3.5}>
          <rect data-r="collar" fill={c('collar', '#ff5a5f')} x="118" y="98" width="38" height="11" rx="5.5" transform="rotate(28 137 103)" />
          <circle data-r="tag" fill={c('tag', '#ffc93c')} cx="140" cy="116" r="6" />
        </Ink>
      </g>
    </>
  );
}

export function Cat({ c, act }) {
  const fur = c('body', '#a9b2c6');
  return (
    <>
      <Shadow rx={46} />
      <g className="a-body">
        <Tube className="p-tail" style={o(132, 170)} d="M132 172 C170 174 176 136 158 116" w={13} fill={fur} region="body" />
        <Ink>
          <ellipse data-r="body" fill={fur} cx="100" cy="142" rx="42" ry="40" />
          <ellipse data-r="belly" fill={c('belly', '#ffffff')} cx="100" cy="152" rx="22" ry="24" />
          <ellipse data-r="body" fill={fur} cx="84" cy="179" rx="14" ry="8" />
          <ellipse data-r="body" fill={fur} cx="116" cy="179" rx="14" ry="8" />
          <g className="p-head" style={o(100, 110)}>
            <path data-r="body" fill={fur} d="M64 66 L68 24 L98 46 Z" />
            <path data-r="body" fill={fur} d="M136 66 L132 24 L102 46 Z" />
            <circle data-r="body" fill={fur} cx="100" cy="82" r="40" />
          </g>
        </Ink>
        <g className="p-head" style={o(100, 110)}>
          <path d="M72 56 L73 36 L88 47 Z M128 56 L127 36 L112 47 Z" fill="#ffb3c1" />
          <path d="M88 46 q4 8 0 14 M100 43 v14 M112 46 q-4 8 0 14" stroke="#7d869b" strokeWidth="4" strokeLinecap="round" fill="none" />
          <Eye x={84} y={84} r={6.5} closed={act} />
          <Eye x={116} y={84} r={6.5} closed={act} />
          <Cheek x={74} y={98} />
          <Cheek x={126} y={98} />
          <path d="M96 95 h8 l-4 5 z" fill="#ff8fa3" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d="M92 102 q4 5 8 0 q4 5 8 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M62 92 h18 M62 102 l18 -4 M138 92 h-18 M138 102 l-18 -4" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        </g>
        {act && <Zzz x={138} y={46} />}
      </g>
    </>
  );
}

export function Rabbit({ c }) {
  const fur = c('body', '#f4efe9');
  return (
    <>
      <Shadow rx={46} />
      <g className="a-body">
        <Ink>
          <g className="p-ear" style={o(88, 74)}>
            <ellipse data-r="body" fill={fur} cx="82" cy="44" rx="12" ry="34" transform="rotate(-12 82 44)" />
          </g>
          <g className="p-ear2" style={o(112, 74)}>
            <ellipse data-r="body" fill={fur} cx="118" cy="44" rx="12" ry="34" transform="rotate(12 118 44)" />
          </g>
          <ellipse data-r="body" fill={fur} cx="100" cy="148" rx="40" ry="34" />
          <ellipse data-r="body" fill={fur} cx="76" cy="179" rx="19" ry="8" />
          <ellipse data-r="body" fill={fur} cx="124" cy="179" rx="19" ry="8" />
          <circle data-r="body" fill={fur} cx="100" cy="98" r="35" />
        </Ink>
        <g className="p-ear" style={o(88, 74)}>
          <ellipse cx="82" cy="46" rx="5" ry="22" transform="rotate(-12 82 44)" fill="#ffb3c1" />
        </g>
        <g className="p-ear2" style={o(112, 74)}>
          <ellipse cx="118" cy="46" rx="5" ry="22" transform="rotate(12 118 44)" fill="#ffb3c1" />
        </g>
        <ellipse data-r="belly" fill={c('belly', '#ffffff')} cx="100" cy="154" rx="20" ry="20" />
        <Eye x={87} y={96} r={6} />
        <Eye x={113} y={96} r={6} />
        <Cheek x={78} y={110} />
        <Cheek x={122} y={110} />
        <ellipse cx="100" cy="107" rx="5" ry="3.8" fill="#ff8fa3" stroke={INK} strokeWidth="2" />
        <path d="M100 111 v5 M93 115 q7 6 14 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <rect x="95.5" y="117" width="9" height="8" rx="2" fill="#fff" stroke={INK} strokeWidth="2.2" />
      </g>
    </>
  );
}

export function Bird({ c, act }) {
  const body = c('body', '#ff7a59');
  return (
    <>
      {!act && <Shadow rx={36} />}
      <g className="a-body">
        <Ink>
          <path data-r="tail" fill={c('tail', '#e2553a')} d="M60 104 L24 86 L30 106 L22 124 L62 118 Z" />
          {!act && <path d="M92 152 l-3 26 m-6 0 h12 M110 152 l3 26 m-6 0 h12" fill="none" stroke="#f5a623" strokeWidth="5" />}
          <circle data-r="body" fill={body} cx="100" cy="110" r="46" />
          <ellipse data-r="belly" fill={c('belly', '#ffe3c8')} cx="108" cy="128" rx="28" ry="22" stroke="none" />
          <path data-r="beak" fill={c('beak', '#ffc93c')} d="M142 98 L168 108 L142 118 Z" />
          <path className="p-wing" style={o(96, 104)} data-r="wing" fill={c('wing', '#d9452f')} d="M98 102 C76 98 60 118 70 142 C92 146 110 128 104 106 Z" />
        </Ink>
        <Eye x={124} y={98} r={6} />
        <Cheek x={130} y={116} r={5.5} />
      </g>
    </>
  );
}

export function Fish({ c }) {
  const body = c('body', '#ff9f1c');
  return (
    <>
      <g className="a-body">
        <Ink>
          <path className="p-tail" style={o(60, 100)} data-r="fin" fill={c('fin', '#ff7a1c')} d="M62 100 L22 70 Q14 100 22 130 Z" />
          <path data-r="fin" fill={c('fin', '#ff7a1c')} d="M88 70 Q104 40 132 66 Z" />
          <path data-r="fin" fill={c('fin', '#ff7a1c')} d="M98 132 Q108 156 128 134 Z" />
          <ellipse data-r="body" fill={body} cx="106" cy="100" rx="58" ry="38" />
          <path data-r="stripe" fill={c('stripe', '#ffffff')} d="M92 64 Q78 100 92 136 L106 138 Q92 100 106 62 Z" />
          <path data-r="stripe" fill={c('stripe', '#ffffff')} d="M124 64 Q114 100 124 136 L134 134 Q126 100 134 66 Z" />
        </Ink>
        <Eye x={146} y={92} r={7} />
        <Cheek x={150} y={110} />
        <ellipse cx="162" cy="106" rx="4.5" ry="5" fill="none" stroke={INK} strokeWidth="3" />
        <Bubbles x={176} y={74} />
      </g>
    </>
  );
}

export function Lion({ c, act }) {
  const fur = c('body', '#f6c25c');
  const mane = c('mane', '#d1702a');
  const bumps = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return [100 + Math.cos(a) * 44, 84 + Math.sin(a) * 44];
  });
  return (
    <>
      <Shadow rx={50} />
      <g className="a-body">
        <Tube className="p-tail" style={o(136, 168)} d="M134 168 C168 170 172 140 160 124" w={9} fill={fur} region="body" />
        <Ink>
          <circle data-r="mane" fill={mane} cx="160" cy="122" r="10" />
          <ellipse data-r="body" fill={fur} cx="100" cy="148" rx="42" ry="34" />
          <ellipse data-r="body" fill={fur} cx="82" cy="179" rx="15" ry="8" />
          <ellipse data-r="body" fill={fur} cx="118" cy="179" rx="15" ry="8" />
          <g className="p-head" style={o(100, 110)}>
            {bumps.map(([x, y], i) => (
              <circle key={i} data-r="mane" fill={mane} cx={x} cy={y} r="17" />
            ))}
            <circle data-r="mane" fill={mane} cx="100" cy="84" r="44" stroke="none" />
            <circle data-r="body" fill={fur} cx="76" cy="58" r="10" />
            <circle data-r="body" fill={fur} cx="124" cy="58" r="10" />
            <circle data-r="body" fill={fur} cx="100" cy="86" r="33" />
          </g>
        </Ink>
        <g className="p-head" style={o(100, 110)}>
          <Eye x={88} y={80} r={5.5} closed={false} />
          <Eye x={112} y={80} r={5.5} />
          {act && <path d="M80 70 l12 4 M120 70 l-12 4" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />}
          <ellipse cx="91" cy="100" rx="11" ry="8" fill="#fff4dc" />
          <ellipse cx="109" cy="100" rx="11" ry="8" fill="#fff4dc" />
          <path d="M94 89 h12 l-6 7 z" fill="#7a3b1c" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          {act ? (
            <ellipse className="p-mouth" style={o(100, 112)} cx="100" cy="112" rx="11" ry="9" fill="#c8384a" stroke={INK} strokeWidth="3" />
          ) : (
            <path d="M92 106 q8 7 16 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          )}
          <Cheek x={74} y={98} />
          <Cheek x={126} y={98} />
        </g>
        {act && (
          <g className="p-roar" stroke="#ff9f1c" strokeWidth="5" strokeLinecap="round" fill="none">
            <path d="M150 84 q10 6 0 14 M162 76 q16 12 0 28 M174 68 q22 18 0 44" />
          </g>
        )}
      </g>
    </>
  );
}

export function Frog({ c }) {
  const skin = c('body', '#62c86f');
  return (
    <>
      <Shadow rx={56} />
      <g className="a-body">
        <Ink>
          <ellipse className="p-leg1" style={o(60, 166)} data-r="body" fill={skin} cx="52" cy="168" rx="24" ry="13" />
          <ellipse className="p-leg2" style={o(140, 166)} data-r="body" fill={skin} cx="148" cy="168" rx="24" ry="13" />
          <ellipse data-r="body" fill={skin} cx="100" cy="138" rx="55" ry="40" />
          <ellipse data-r="belly" fill={c('belly', '#d9f5b5')} cx="100" cy="152" rx="32" ry="22" />
          <circle data-r="body" fill={skin} cx="72" cy="96" r="21" />
          <circle data-r="body" fill={skin} cx="128" cy="96" r="21" />
          <circle fill="#fff" cx="72" cy="94" r="13" />
          <circle fill="#fff" cx="128" cy="94" r="13" />
          <ellipse data-r="body" fill={skin} cx="80" cy="178" rx="12" ry="6" />
          <ellipse data-r="body" fill={skin} cx="120" cy="178" rx="12" ry="6" />
        </Ink>
        <Eye x={73} y={95} r={6} />
        <Eye x={129} y={95} r={6} />
        <Cheek x={68} y={128} r={7} />
        <Cheek x={132} y={128} r={7} />
        <path d="M74 126 q26 20 52 0" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="90" cy="112" r="2.5" fill={INK} opacity=".5" />
        <circle cx="110" cy="112" r="2.5" fill={INK} opacity=".5" />
      </g>
    </>
  );
}

export function Apple({ c, act }) {
  return (
    <>
      <Shadow rx={50} />
      <g className="a-body">
        <Tube d="M100 64 q0 -18 10 -28" w={7} fill={c('stem', '#8a5a32')} region="stem" />
        <Ink>
          <path className="p-leaf" style={o(106, 50)} data-r="leaf" fill={c('leaf', '#2bb673')} d="M106 50 C116 28 142 30 150 38 C140 54 120 58 106 50 Z" />
          <path data-r="fruit" fill={c('fruit', '#ff4b4b')} d="M100 66 C70 46 34 64 38 112 C42 156 74 184 100 172 C126 184 158 156 162 112 C166 64 130 46 100 66 Z" />
        </Ink>
        <ellipse cx="66" cy="96" rx="9" ry="16" fill="#fff" opacity=".55" transform="rotate(20 66 96)" />
        {act && (
          <>
            <Sparkle x={160} y={62} s={11} />
            <Sparkle x={42} y={150} s={8} />
          </>
        )}
      </g>
    </>
  );
}

export function Banana({ c, act }) {
  return (
    <>
      <Shadow rx={56} />
      <g className="a-body">
        <Ink>
          <path data-r="fruit" fill={c('fruit', '#ffd84d')} d="M56 52 C38 118 86 176 160 160 C172 158 170 146 158 146 C102 150 76 112 76 54 C76 44 60 42 56 52 Z" />
          <path data-r="tip" fill={c('tip', '#7a5a2a')} d="M56 52 L58 34 L74 36 L76 54 Z" />
          <path data-r="tip" fill={c('tip', '#7a5a2a')} d="M160 160 L168 152 L170 160 Z" />
        </Ink>
        <path d="M70 70 C68 110 92 142 132 152" fill="none" stroke="#e6b62c" strokeWidth="4" strokeLinecap="round" />
        <path d="M64 92 C66 104 70 114 76 122" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".6" />
        {act && <Sparkle x={150} y={70} s={11} />}
      </g>
    </>
  );
}

export function Mango({ c, act }) {
  return (
    <>
      <Shadow rx={50} />
      <g className="a-body">
        <Tube d="M138 58 q6 -14 0 -26" w={6} fill={c('stem', '#8a5a32')} region="stem" />
        <Ink>
          <path className="p-leaf" style={o(140, 44)} data-r="leaf" fill={c('leaf', '#2bb673')} d="M140 44 C150 24 176 22 184 30 C176 48 156 52 140 44 Z" />
          <path data-r="fruit" fill={c('fruit', '#ffb21e')} d="M62 124 C48 72 108 34 150 62 C178 84 168 152 120 170 C88 182 70 156 62 124 Z" />
          <path data-r="blush" fill={c('blush', '#ff7a3c')} d="M120 170 C150 160 170 128 162 96 C148 128 128 146 98 156 C104 166 112 172 120 170 Z" stroke="none" />
        </Ink>
        <ellipse cx="84" cy="96" rx="9" ry="18" fill="#fff" opacity=".5" transform="rotate(30 84 96)" />
        {act && (
          <g className="p-drip" fill="#ffd24d" stroke={INK} strokeWidth="2.5">
            <path d="M58 150 q-6 10 0 14 q6 -4 0 -14 z" />
            <path d="M74 168 q-5 8 0 11 q5 -3 0 -11 z" />
          </g>
        )}
      </g>
    </>
  );
}

export function Orange({ c, act }) {
  const dots = [[76, 96], [92, 128], [120, 104], [132, 140], [70, 140], [108, 156], [140, 86]];
  return (
    <>
      <Shadow rx={52} />
      <g className="a-body">
        <Tube d="M100 58 v-14" w={6} fill={c('stem', '#8a5a32')} region="stem" />
        <Ink>
          <path className="p-leaf" style={o(102, 50)} data-r="leaf" fill={c('leaf', '#2bb673')} d="M102 50 C108 30 134 28 142 36 C134 52 114 56 102 50 Z" />
          <circle data-r="fruit" fill={c('fruit', '#ff9a1f')} cx="100" cy="116" r="60" />
        </Ink>
        {dots.map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill="#e07800" opacity=".7" />
        ))}
        <ellipse cx="72" cy="92" rx="9" ry="16" fill="#fff" opacity=".5" transform="rotate(30 72 92)" />
        {act && (
          <Ink width={3.5}>
            <circle data-r="slice" fill={c('slice', '#ffcf6b')} cx="160" cy="160" r="24" />
            <path d="M160 140 v40 M140 160 h40 M146 146 l28 28 M174 146 l-28 28" stroke="#ff9a1f" strokeWidth="3" />
          </Ink>
        )}
      </g>
    </>
  );
}

export function Grapes({ c, act }) {
  const rows = [
    [70, 86, 102, 118, 134],
    [78, 94, 110, 126],
    [86, 102, 118],
    [94, 110],
    [102],
  ].flatMap((xs, r) => xs.map((x) => [x - 2, 76 + r * 24]));
  return (
    <>
      <Shadow rx={42} />
      <g className="a-body">
        <Tube d="M100 64 q-2 -18 8 -30" w={6} fill={c('stem', '#8a5a32')} region="stem" />
        <Ink>
          <path className="p-leaf" style={o(104, 50)} data-r="leaf" fill={c('leaf', '#2bb673')} d="M104 50 C96 30 70 28 60 38 C70 54 92 58 104 50 Z" />
          {rows.map(([x, y]) => (
            <circle key={`${x}-${y}`} data-r="fruit" fill={c('fruit', '#8b5cf6')} cx={x} cy={y} r="16" />
          ))}
        </Ink>
        {rows.map(([x, y]) => (
          <circle key={`h${x}-${y}`} cx={x - 5} cy={y - 5} r="4" fill="#fff" opacity=".45" />
        ))}
        {act && <Sparkle x={160} y={80} s={10} />}
      </g>
    </>
  );
}

export function Ball({ c }) {
  return (
    <>
      <Shadow rx={46} />
      <g className="a-body">
        <g className="p-spin" style={o(100, 118)}>
          <Ink>
            <circle data-r="ball" fill={c('ball', '#3d8bff')} cx="100" cy="118" r="60" />
            <path data-r="stripe" fill={c('stripe', '#ffffff')} d="M46 92 C78 104 122 104 154 92 C158 100 160 106 160 112 C122 126 78 126 40 112 C40 106 42 98 46 92 Z" />
            <path data-r="star" fill={c('star', '#ffc93c')} d="M100 136 l7 12 l13 2 l-10 9 l3 13 l-13 -7 l-13 7 l3 -13 l-10 -9 l13 -2 z" strokeWidth="3" />
          </Ink>
        </g>
        <ellipse cx="72" cy="80" rx="12" ry="8" fill="#fff" opacity=".5" transform="rotate(-30 72 80)" />
      </g>
    </>
  );
}

export function Water({ c, act }) {
  return (
    <>
      <Shadow rx={40} />
      <g className="a-body">
        <Ink>
          <path data-r="glass" fill={c('glass', '#eaf6ff')} d="M58 46 L70 178 H130 L142 46 Z" />
          <path className="p-wave" style={o(100, 86)} data-r="water" fill={c('water', '#4fb3ff')} d="M63 84 Q82 74 100 84 Q118 94 137 84 L131 172 H69 Z" />
        </Ink>
        {act && (
          <Ink width={3}>
            <rect data-r="ice" fill={c('ice', '#ffffff')} x="80" y="94" width="20" height="20" rx="4" transform="rotate(-12 90 104)" />
            <rect data-r="ice" fill={c('ice', '#ffffff')} x="104" y="104" width="18" height="18" rx="4" transform="rotate(14 113 113)" />
          </Ink>
        )}
        <path d="M76 100 L82 164" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".7" />
        <Ink width={3.5}>
          <path data-r="water" fill={c('water', '#4fb3ff')} d="M160 76 q-12 16 0 20 q12 -4 0 -20 z" />
          <path data-r="water" fill={c('water', '#4fb3ff')} d="M38 110 q-9 12 0 15 q9 -3 0 -15 z" />
        </Ink>
        {act && (
          <g stroke="#7fc8ff" strokeWidth="3.5" strokeLinecap="round" className="p-spark">
            <path d="M164 128 v18 M155 137 h18 M158 131 l12 12 M170 131 l-12 12" />
          </g>
        )}
      </g>
    </>
  );
}

export function House({ c }) {
  return (
    <>
      <Shadow rx={66} />
      <g className="a-body">
        <g className="p-smoke" fill="#e3e7f2" stroke={INK} strokeWidth="3">
          <circle cx="136" cy="30" r="8" />
          <circle cx="146" cy="16" r="6" />
        </g>
        <Ink>
          <rect data-r="chimney" fill={c('chimney', '#c96a4a')} x="124" y="40" width="20" height="38" rx="3" />
          <rect data-r="wall" fill={c('wall', '#6fb3ff')} x="46" y="96" width="108" height="84" rx="6" />
          <path data-r="roof" fill={c('roof', '#ff5a5f')} d="M30 104 L100 38 L170 104 Q172 112 162 112 H38 Q28 112 30 104 Z" />
          <path data-r="door" fill={c('door', '#a0663b')} d="M86 180 V140 Q86 126 100 126 Q114 126 114 140 V180 Z" />
          <rect className="p-glow" data-r="window" fill={c('window', '#ffe27a')} x="56" y="124" width="22" height="22" rx="4" />
          <rect className="p-glow" data-r="window" fill={c('window', '#ffe27a')} x="122" y="124" width="22" height="22" rx="4" />
          <circle data-r="window" fill={c('window', '#ffe27a')} cx="100" cy="82" r="10" />
        </Ink>
        <path d="M67 124 v22 M56 135 h22 M133 124 v22 M122 135 h22" stroke={INK} strokeWidth="3" />
        <circle cx="108" cy="156" r="2.8" fill={INK} />
      </g>
    </>
  );
}

export function Car({ c, act }) {
  const wheel = (x) => (
    <g className="p-wheel" style={o(x, 150)} key={x}>
      <circle cx={x} cy="150" r="20" fill="#3a3d5c" stroke={INK} strokeWidth="4.5" />
      <circle data-r="hub" cx={x} cy="150" r="9" fill={c('hub', '#d7dceb')} stroke={INK} strokeWidth="3" />
      <path d={`M${x} 141 v18 M${x - 9} 150 h18`} stroke={INK} strokeWidth="2.5" />
    </g>
  );
  return (
    <>
      <Shadow rx={74} y={172} />
      <g className="a-body">
        {act && <SpeedLines x={22} y={104} />}
        <Ink>
          <path data-r="body" fill={c('body', '#ff5a5f')} d="M28 142 V120 Q30 104 46 102 L70 100 L88 72 Q92 66 100 66 H140 Q148 66 152 74 L166 100 Q184 102 184 120 V142 Q184 150 176 150 H36 Q28 150 28 142 Z" />
          <path data-r="window" fill={c('window', '#bfe6ff')} d="M96 76 H124 V100 H80 Z" />
          <path data-r="window" fill={c('window', '#bfe6ff')} d="M132 76 H146 L156 100 H132 Z" />
          <circle data-r="light" fill={c('light', '#ffe27a')} cx="174" cy="118" r="6" strokeWidth="3" />
        </Ink>
        <path d="M128 104 V140 M112 116 h10" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        {wheel(62)}
        {wheel(150)}
      </g>
    </>
  );
}

export function Book({ c, act }) {
  return (
    <>
      <Shadow rx={74} />
      <g className="a-body">
        <Ink>
          <path data-r="cover" fill={c('cover', '#8b5cf6')} d="M22 74 V172 Q60 160 100 176 Q140 160 178 172 V74 Q140 64 100 78 Q60 64 22 74 Z" />
          <path data-r="page" fill={c('page', '#ffffff')} d="M100 74 C80 60 52 58 30 66 V160 C52 152 80 152 100 166 Z" />
          <path data-r="page" fill={c('page', '#ffffff')} d="M100 74 C120 60 148 58 170 66 V160 C148 152 120 152 100 166 Z" />
          <path className="p-page" style={o(100, 120)} data-r="page" fill={c('page', '#fff8ec')} d="M100 74 C114 56 134 52 150 54 V146 C134 146 114 150 100 166 Z" />
        </Ink>
        <g stroke="#b9bfd8" strokeWidth="4" strokeLinecap="round">
          <path d="M42 86 q22 -6 46 2 M42 102 q22 -6 46 2 M42 118 q22 -6 46 2 M42 134 q16 -4 30 0" />
        </g>
        <circle cx="64" cy="146" r="6" fill="#ff5a5f" />
        {act && (
          <>
            <Sparkle x={176} y={50} s={12} />
            <Sparkle x={26} y={50} s={9} />
          </>
        )}
      </g>
    </>
  );
}

/** word key → drawing. Keys are the English target word, lower case. */
