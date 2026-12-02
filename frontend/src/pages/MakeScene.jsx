import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FlipHorizontal, Mic, Minus, Plus, RotateCcw, Square, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { loroLine } from '../lib/i18n';
import { similarity } from '../lib/similarity';
import { SCENE_PROPS, describe, sentence } from '../lib/sceneWords';
import useAsync from '../hooks/useAsync';
import useLoro, { unlockAudio } from '../hooks/useLoro';
import useSpeechRecognition from '../hooks/useSpeechRecognition';
import useSound from '../hooks/useSound';
import { useApp } from '../context/AppContext';
import { Confetti, ErrorState, IconButton, LoadingLoro, Screen, TopBar } from '../components/ui';
import { Caption, TalkingLoro } from '../components/voice';
import { LORO_POSES } from '../components/loroPoses';
import { Art } from '../art/WordPicture';
import { Backdrop } from '../art/Backdrop';
import { artKey } from '../art/registry';

const RATIO = 0.8; // stage is 4:5 (width / height)
const MAX_ITEMS = 10;
const BACKGROUNDS = ['meadow', 'beach', 'pond', 'room', 'jungle', 'savanna', 'space', 'night'];
const SIZE = { tree: 40, table: 44, pond: 52, house: 38, bush: 34, sun: 18, cloud: 26, basket: 30, nest: 28, car: 34, rock: 26, star: 14, heart: 14, flower: 16, bone: 16, carrot: 18, bowl: 22 };
const storageKey = (childId) => `loro.scene.${childId}`;

function loadScene(childId) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(childId)));
    if (saved && Array.isArray(saved.items)) return saved;
  } catch {
    // ignore
  }
  return { bg: 'meadow', items: [] };
}

/**
 * Make-a-scene: drag word stickers onto a background. Whenever something lands near
 * something else, LORO says the sentence ("The cat is on the house!") and the child
 * says it back. Teaches on / in / under / next to and whole sentences.
 */
export default function MakeScene() {
  const navigate = useNavigate();
  const { childId, lang, t } = useApp();
  const sfx = useSound();
  const { speak, cancel, store } = useLoro(lang);
  const recognition = useSpeechRecognition(lang === 'TL' ? 'fil-PH' : 'en-US');
  const { data: dictionary, error, reload } = useAsync((signal) => api.children.dictionary(childId, lang, { signal }), [childId, lang]);

  const [scene, setScene] = useState(() => loadScene(childId));
  const [selected, setSelected] = useState(null);
  const [said, setSaid] = useState(null); // { text } — the sentence to say back
  const [bubble, setBubble] = useState('');
  const [listening, setListening] = useState(false);
  const [cheer, setCheer] = useState(0);
  const stageRef = useRef(null);
  const drag = useRef(null);
  const sceneRef = useRef(scene);

  useEffect(() => {
    sceneRef.current = scene;
    try {
      localStorage.setItem(storageKey(childId), JSON.stringify(scene));
    } catch {
      // storage blocked: the scene just isn't kept
    }
  }, [scene, childId]);

  const words = useMemo(
    () => (dictionary?.entries ?? []).filter((e) => artKey(e)).map((e) => ({ key: artKey(e), name: e.word, mastered: e.status === 'MASTERED' })),
    [dictionary],
  );
  const name = useCallback(
    (k) => {
      if (k === 'loro') return 'LORO';
      const w = words.find((x) => x.key === k);
      return (w?.name ?? SCENE_PROPS[k]?.[lang] ?? k).toLowerCase();
    },
    [words, lang],
  );

  const say = useCallback(
    async (text) => {
      setBubble(text);
      await speak(text);
    },
    [speak],
  );

  useEffect(() => {
    if (dictionary && sceneRef.current.items.length === 0) say(loroLine(lang, 'sceneStart'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dictionary]);

  const update = (fn) => setScene((s) => ({ ...s, items: fn(s.items) }));

  const narrate = (id) => {
    const items = sceneRef.current.items;
    const a = items.find((it) => it.id === id);
    if (!a) return;
    const found = describe(a, items, RATIO);
    if (!found) return;
    const text = sentence(lang, a, found.rel, found.other, name);
    sfx('sticker');
    setSaid({ text });
    say(text);
  };

  const add = (k) => {
    unlockAudio();
    if (sceneRef.current.items.length >= MAX_ITEMS) return;
    sfx('tap');
    const id = Date.now();
    const n = sceneRef.current.items.length;
    update((items) => [...items, { id, k, x: 30 + ((n * 17) % 40), y: 40 + ((n * 11) % 25), s: SIZE[k] ?? 26, flip: false }]);
    setSelected(id);
    const nm = name(k);
    say(`${nm.charAt(0).toUpperCase()}${nm.slice(1)}!`);
  };

  const onDown = (e, id) => {
    e.preventDefault();
    unlockAudio();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const r = stageRef.current.getBoundingClientRect();
    const it = sceneRef.current.items.find((x) => x.id === id);
    drag.current = { id, dx: e.clientX - (r.left + (it.x / 100) * r.width), dy: e.clientY - (r.top + (it.y / 100) * r.height), moved: false };
    setSelected(id);
    // bring to front
    update((items) => [...items.filter((x) => x.id !== id), it]);
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const r = stageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - d.dx - r.left) / r.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - d.dy - r.top) / r.height) * 100));
    d.moved = true;
    update((items) => items.map((it) => (it.id === d.id ? { ...it, x, y } : it)));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) narrate(d.id);
  };

  const resize = (delta) => update((items) => items.map((it) => (it.id === selected ? { ...it, s: Math.max(10, Math.min(70, it.s + delta)) } : it)));
  const flip = () => update((items) => items.map((it) => (it.id === selected ? { ...it, flip: !it.flip } : it)));
  const remove = () => {
    sfx('tap');
    update((items) => items.filter((it) => it.id !== selected));
    setSelected(null);
  };
  const clear = () => {
    cancel();
    setScene((s) => ({ ...s, items: [] }));
    setSaid(null);
    setSelected(null);
  };

  const sayBack = async () => {
    if (!said) return;
    unlockAudio();
    cancel();
    if (!recognition.supported) return;
    sfx('mic-on');
    setListening(true);
    const heard = (await recognition.listen()) ?? '';
    setListening(false);
    if (similarity(heard, said.text) >= 55) {
      sfx('correct');
      setCheer((c) => c + 1);
      say(loroLine(lang, 'storyGood'));
    } else {
      sfx('try-again');
      await say(loroLine(lang, 'sceneSayIt'));
      say(said.text);
    }
  };

  if (error) {
    return (
      <Screen>
        <ErrorState error={error} onRetry={reload} />
      </Screen>
    );
  }
  if (!dictionary) {
    return (
      <Screen>
        <LoadingLoro />
      </Screen>
    );
  }

  const sel = scene.items.find((it) => it.id === selected);

  return (
    <Screen className="paper">
      {cheer > 0 && <Confetti key={cheer} pieces={30} />}
      <TopBar
        title={t('makeScene')}
        onBack={() => {
          cancel();
          navigate('/home');
        }}
        right={
          <IconButton label={t('clearAll')} onClick={clear}>
            <RotateCcw size={20} />
          </IconButton>
        }
      />

      <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-4">
        {/* Stage */}
        <div
          ref={stageRef}
          className="art m-alive relative aspect-[4/5] w-full shrink-0 touch-none overflow-hidden rounded-[1.75rem] border-4 border-white shadow-[0_6px_0_0_rgba(27,37,80,0.10)]"
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerDown={(e) => e.target === e.currentTarget && setSelected(null)}
        >
          <Backdrop name={scene.bg} className="pointer-events-none absolute inset-0 h-full w-full" />
          {scene.items.length === 0 && (
            <p className="absolute inset-x-6 top-6 rounded-2xl bg-white/85 p-3 text-center font-display text-sm font-semibold text-ink-soft">{t('sceneEmpty')}</p>
          )}
          {scene.items.map((it) => (
            <div
              key={it.id}
              onPointerDown={(e) => onDown(e, it.id)}
              className={`absolute aspect-square cursor-grab touch-none select-none rounded-2xl ${it.id === selected ? 'outline-3 outline-dashed outline-white/90' : ''}`}
              style={{ left: `${it.x - it.s / 2}%`, top: `${it.y - (it.s * RATIO) / 2}%`, width: `${it.s}%`, transform: it.flip ? 'scaleX(-1)' : undefined }}
            >
              {it.k === 'loro' ? (
                <img src={LORO_POSES.perch} alt="LORO" draggable={false} className="pointer-events-none h-full w-full object-contain" />
              ) : (
                <Art k={it.k} size="100%" motion="alive" className="pointer-events-none" />
              )}
            </div>
          ))}
          {sel && (
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-white/95 p-1.5 shadow-lg">
              <IconButton label={t('smaller')} onClick={() => resize(-6)}>
                <Minus size={18} />
              </IconButton>
              <IconButton label={t('bigger')} onClick={() => resize(6)}>
                <Plus size={18} />
              </IconButton>
              <IconButton label="Flip" onClick={flip}>
                <FlipHorizontal size={18} />
              </IconButton>
              <IconButton label={t('remove')} onClick={remove}>
                <Trash2 size={18} className="text-coral" />
              </IconButton>
            </div>
          )}
        </div>

        {/* LORO says the sentence; the child says it back */}
        <div className="flex items-end gap-2">
          <TalkingLoro store={store} pose={listening ? 'listen' : cheer ? 'cheer' : 'idle-anim'} size={64} />
          <div className="flex flex-1 items-center gap-2">
            {bubble && <Caption store={store} text={bubble} className="mb-2 flex-1 text-[15px]" />}
            {said && recognition.supported && (
              <button
                type="button"
                onClick={listening ? () => recognition.stop() : sayBack}
                className={`btn-3d mb-2 h-14 w-14 shrink-0 rounded-full text-white ${listening ? 'bg-coral [--btn-shadow:var(--color-coral-dark)]' : 'bg-grape [--btn-shadow:var(--color-grape-dark)]'}`}
                aria-label={t('sayItBack')}
              >
                {listening ? <Square size={22} className="fill-white" /> : <Mic size={26} />}
              </button>
            )}
          </div>
        </div>

        {/* Backgrounds */}
        <div className="no-scrollbar -mx-4 flex shrink-0 gap-2 overflow-x-auto px-4">
          {BACKGROUNDS.map((bg) => (
            <button
              key={bg}
              type="button"
              aria-label={bg}
              onClick={() => {
                sfx('tap');
                setScene((s) => ({ ...s, bg }));
              }}
              className={`h-12 w-16 shrink-0 overflow-hidden rounded-xl border-4 ${scene.bg === bg ? 'border-loro' : 'border-white'}`}
            >
              <Backdrop name={bg} className="h-full w-full" />
            </button>
          ))}
        </div>

        {/* Sticker tray */}
        <p className="px-1 font-display text-sm font-semibold text-ink-soft">{t('sceneHint')}</p>
        <div className="grid grid-cols-5 gap-2">
          <TrayButton label="LORO" onClick={() => add('loro')}>
            <img src={LORO_POSES.perch} alt="" className="h-full w-full object-contain" />
          </TrayButton>
          {words.map((w) => (
            <TrayButton key={w.key} label={w.name} star={w.mastered} onClick={() => add(w.key)}>
              <Art k={w.key} size="100%" />
            </TrayButton>
          ))}
          {Object.keys(SCENE_PROPS).map((k) => (
            <TrayButton key={k} label={SCENE_PROPS[k][lang] ?? k} onClick={() => add(k)}>
              <Art k={k} size="100%" />
            </TrayButton>
          ))}
        </div>
      </div>
    </Screen>
  );
}

function TrayButton({ label, star, onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="relative flex flex-col items-center rounded-2xl bg-white p-1 shadow-[0_4px_0_0_rgba(27,37,80,0.08)] active:scale-95">
      <span className="block aspect-square w-full">{children}</span>
      <span className="max-w-full truncate text-[10px] font-bold capitalize text-ink-soft">{label}</span>
      {star && <span className="absolute -right-1 -top-1 text-xs">⭐</span>}
    </button>
  );
}
