import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Printer, Undo2 } from 'lucide-react';
import { api } from '../lib/api';
import { loroLine } from '../lib/i18n';
import { CRAYONS, loadColourings, saveColouring } from '../lib/colouring';
import { colourName } from '../lib/sceneWords';
import useAsync from '../hooks/useAsync';
import useLoro, { unlockAudio } from '../hooks/useLoro';
import useSound, { useMusic } from '../hooks/useSound';
import { useApp } from '../context/AppContext';
import { Button, Confetti, ErrorState, IconButton, LoadingLoro, Screen, Scroll, TopBar } from '../components/ui';
import { Caption, TalkingLoro } from '../components/voice';
import WordPicture from '../art/WordPicture';
import { artKey } from '../art/registry';

/** Tagalog linker: "pusa" → "pusang", "ibon" → "ibong", "aklat" → "aklat na". */
const linked = (w) => (/[aeiou]$/i.test(w) ? `${w}ng` : /n$/i.test(w) ? `${w}g` : `${w} na`);

function useWords() {
  const { childId, lang } = useApp();
  return useAsync(
    async (signal) => {
      const d = await api.children.dictionary(childId, lang, { signal });
      return d.entries.filter((e) => artKey(e)).map((e) => ({ key: artKey(e), name: e.word }));
    },
    [childId, lang],
  );
}

/** Colouring book: every word's picture as an outline to paint. */
export function ColouringBook() {
  const navigate = useNavigate();
  const { childId, t } = useApp();
  const sfx = useSound();
  useMusic();
  const { data, error, loading, reload } = useWords();
  const saved = useMemo(() => loadColourings(childId), [childId]);
  return (
    <Screen className="paper">
      <TopBar title={t('colouring')} onBack={() => navigate('/home')} />
      <Scroll>
        {loading && <LoadingLoro />}
        {error && <ErrorState error={error} onRetry={reload} />}
        <div className="grid grid-cols-3 gap-3">
          {(data ?? []).map((w, i) => (
            <button
              key={w.key}
              type="button"
              onClick={() => {
                sfx('tap');
                navigate(`/play/colour/${w.key}`);
              }}
              className="sticker flex animate-rise flex-col items-center p-2 active:scale-95"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <WordPicture word={w.key} size={80} fills={saved[w.key] ?? {}} />
              <span className="truncate font-display text-xs font-bold">{w.name}</span>
            </button>
          ))}
        </div>
      </Scroll>
    </Screen>
  );
}

/** Painting one picture: pick a crayon (LORO says its colour), tap the picture to fill. */
export function ColouringPage() {
  const { word } = useParams();
  const navigate = useNavigate();
  const { childId, lang, t } = useApp();
  const sfx = useSound();
  const { speak, cancel, store, isSpeaking } = useLoro(lang);
  const { data } = useWords();
  const [fills, setFills] = useState(() => loadColourings(childId)[word] ?? {});
  const [history, setHistory] = useState([]);
  const [crayon, setCrayon] = useState(CRAYONS[0]);
  const [bubble, setBubble] = useState(() => loroLine(lang, 'colourStart'));
  const [party, setParty] = useState(0);
  const name = data?.find((w) => w.key === word)?.name ?? word;

  const say = (text) => {
    setBubble(text);
    speak(text);
  };

  const pick = (c) => {
    unlockAudio();
    sfx('tap');
    setCrayon(c);
    const n = colourName(c, lang);
    if (n) say(`${n.charAt(0).toUpperCase()}${n.slice(1)}!`);
  };

  const paint = (region) => {
    sfx('tap');
    setHistory((h) => [...h, fills]);
    setFills((f) => ({ ...f, [region]: crayon }));
  };

  const undo = () => {
    if (!history.length) return;
    setFills(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  };

  const done = () => {
    unlockAudio();
    saveColouring(childId, word, fills);
    sfx('fanfare');
    setParty((p) => p + 1);
    // the colour used most, so LORO can name it: "a purple cat!"
    const counts = Object.values(fills).reduce((m, c) => ((m[c] = (m[c] ?? 0) + 1), m), {});
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
    const line = loroLine(lang, 'colourDone');
    const colour = top ? colourName(top, lang) : '';
    say(colour ? `${line} ${lang === 'TL' ? `${linked(name)} kulay ${colour}!` : `A ${colour} ${name.toLowerCase()}!`}` : line);
  };

  return (
    <Screen className="paper">
      {party > 0 && <Confetti key={party} pieces={50} />}
      <TopBar
        title={name}
        onBack={() => {
          cancel();
          navigate('/play/colour');
        }}
        right={
          <IconButton label={t('printIt')} onClick={() => window.open(`/print/colour/${word}`, '_blank')}>
            <Printer size={20} />
          </IconButton>
        }
      />
      <div className="no-scrollbar flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto px-5 pb-5">
        <div className="sticker flex w-full justify-center p-3">
          <WordPicture word={word} size={280} fills={fills} onRegion={paint} />
        </div>
        <div className="flex w-full items-end gap-2">
          <TalkingLoro store={store} pose={party ? 'cheer' : isSpeaking ? 'talk' : 'idle-anim'} size={64} />
          {bubble && <Caption store={store} text={bubble} className="mb-2 flex-1" />}
        </div>
        <div className="grid w-full grid-cols-7 gap-2" role="radiogroup" aria-label={t('colourHint')}>
          {CRAYONS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={crayon === c}
              aria-label={colourName(c, lang)}
              onClick={() => pick(c)}
              className={`aspect-square rounded-full border-4 transition-transform ${crayon === c ? 'scale-110 border-ink' : 'border-white'} shadow-[0_3px_0_0_rgba(27,37,80,0.15)]`}
              style={{ background: c }}
            />
          ))}
        </div>
        <div className="grid w-full grid-cols-2 gap-3">
          <Button variant="white" size="lg" onClick={undo} disabled={!history.length}>
            <Undo2 size={20} /> {t('undo')}
          </Button>
          <Button variant="leaf" size="lg" onClick={done}>
            <Check size={20} /> {t('done')}
          </Button>
        </div>
      </div>
    </Screen>
  );
}
