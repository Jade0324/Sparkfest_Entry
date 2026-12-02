import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Check, Mic, RotateCcw, Square, X } from 'lucide-react';
import { api } from '../lib/api';
import { loroLine } from '../lib/i18n';
import { similarity } from '../lib/similarity';
import { themeFor } from '../lib/themes';
import useAsync from '../hooks/useAsync';
import useLoro, { unlockAudio } from '../hooks/useLoro';
import useSpeechRecognition from '../hooks/useSpeechRecognition';
import useSound from '../hooks/useSound';
import { useApp } from '../context/AppContext';
import { Button, Confetti, ErrorState, IconButton, LoadingLoro, Screen } from '../components/ui';
import { Caption } from '../components/voice';
import StoryScene from '../art/StoryScene';
import { artKey } from '../art/registry';

const PASS = 60;

/**
 * Read-along story. LORO reads each page (words light up as he says them); on a
 * picture page he pauses and the child says the word to keep the story going.
 */
export default function StoryPlayer() {
  const { storyId } = useParams();
  const navigate = useNavigate();
  const backTo = useLocation().state?.from ?? '/learn';
  const { childId, child, lang, t } = useApp();
  const sfx = useSound();
  const theme = themeFor(child?.theme);
  const { data: story, error, reload } = useAsync((signal) => api.children.story(childId, storyId, lang, { signal }), [childId, storyId, lang]);

  const { speak, cancel, wait, isSpeaking, store, prefetch } = useLoro(lang);
  const recognition = useSpeechRecognition(lang === 'TL' ? 'fil-PH' : 'en-US');
  const [page, setPage] = useState(-1); // -1 = intro
  const [phase, setPhase] = useState('reading'); // reading | waiting | listening | revealed | done
  const [bubble, setBubble] = useState('');
  const [tries, setTries] = useState(0);
  const [reward, setReward] = useState(null);
  const runRef = useRef(0);
  const bumpRun = useCallback(() => {
    runRef.current += 1;
  }, []);

  const say = useCallback(
    async (text, run, opts) => {
      if (!text || runRef.current !== run) return runRef.current === run;
      setBubble(text);
      await speak(text, opts);
      return runRef.current === run;
    },
    [speak],
  );

  const p = story?.pages?.[page];

  // Read the current page
  useEffect(() => {
    if (!story || page < -1) return;
    const run = ++runRef.current;
    setTries(0);
    (async () => {
      if (page === -1) {
        prefetch(story.pages.slice(0, 2).flatMap((pg) => [pg.before, pg.after]));
        await wait(400);
        if (await say(story.title, run)) {
          await wait(250);
          if (await say(loroLine(lang, 'storyStart'), run)) setPage(0);
        }
        return;
      }
      const next = story.pages[page + 1];
      if (next) prefetch([next.before, next.after]);
      setPhase('reading');
      if (!(await say(p.before, run))) return;
      if (p.word) {
        await wait(250);
        setPhase('waiting');
        await say(loroLine(lang, 'storySayIt'), run);
      } else {
        await wait(700);
        if (runRef.current === run) turnPage(run);
      }
    })();
    return bumpRun;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story, page]);

  const turnPage = async (run) => {
    if (page + 1 < story.pages.length) {
      sfx('page');
      setPage(page + 1);
      return;
    }
    setPhase('done');
    sfx('fanfare');
    try {
      const r = await api.children.completeStory(childId, story.id, lang);
      setReward(r);
    } catch {
      setReward({ starsEarned: 0 });
    }
    await say(loroLine(lang, 'storyEnd'), run);
  };

  const wordSaid = async (run) => {
    sfx('correct');
    setPhase('revealed');
    // Short reaction + the word as separate clips: both are cached once and reused everywhere.
    if (!(await say(loroLine(lang, 'storyGood'), run))) return;
    if (!(await say(p.word, run))) return;
    if (p.after && !(await say(p.after, run))) return;
    await wait(500);
    if (runRef.current === run) turnPage(run);
  };

  const listen = async () => {
    unlockAudio();
    cancel();
    sfx('mic-on');
    const run = ++runRef.current;
    if (!recognition.supported) {
      wordSaid(run);
      return;
    }
    setPhase('listening');
    setBubble(t('listening'));
    const heard = (await Promise.race([recognition.listen(), wait(7000).then(() => (recognition.stop(), ''))])) ?? '';
    if (runRef.current !== run) return;
    if (similarity(heard, p.word) >= PASS) {
      wordSaid(run);
      return;
    }
    const n = tries + 1;
    setTries(n);
    sfx('try-again');
    if (n >= 2) {
      setPhase('revealed');
      if (!(await say(loroLine(lang, 'storyTogether', { word: p.word }), run, { slow: true }))) return;
      wordSaid(run);
    } else {
      setPhase('waiting');
      if (await say(loroLine(lang, 'incorrect'), run)) await say(p.word, run, { slow: true });
    }
  };

  const replay = () => {
    unlockAudio();
    const cur = page;
    setPage(-2);
    setTimeout(() => setPage(cur), 0);
  };

  const close = () => {
    runRef.current++;
    cancel();
    navigate(backTo);
  };

  if (error) {
    return (
      <Screen>
        <ErrorState error={error} onRetry={reload} />
      </Screen>
    );
  }
  if (!story) {
    return (
      <Screen>
        <LoadingLoro />
      </Screen>
    );
  }

  const shown = p ?? (page === -1 ? null : story.pages[0]);
  // LORO acts in the scene: his pose comes from the page, and reacts to the child.
  const scenePose = shown?.scene?.loro?.pose;
  const pose =
    phase === 'done' ? 'sing'
      : phase === 'listening' ? 'listen'
        : phase === 'revealed' ? 'cheer'
          : phase === 'waiting' ? 'curious'
            : scenePose && !(isSpeaking && ['curious', 'perch', 'idle'].includes(scenePose)) ? scenePose
              : isSpeaking ? 'talk' : 'idle-anim';
  const lastScene = story.pages[story.pages.length - 1]?.scene;

  return (
    <div className="relative flex h-full flex-col overflow-hidden" style={{ background: theme.bg }}>
      {phase === 'revealed' && <Confetti key={page} pieces={24} />}
      {reward && <Confetti key="end" pieces={70} />}
      <header className="flex shrink-0 items-center gap-3 px-5 pt-5">
        <IconButton label={t('leave')} onClick={close}>
          <X size={22} strokeWidth={3} />
        </IconButton>
        <div className="flex flex-1 justify-center gap-1.5">
          {story.pages.map((_, i) => (
            <span key={i} className={`h-2.5 rounded-full transition-all ${i === page ? 'w-6 bg-grape' : i < page ? 'w-2.5 bg-grape/60' : 'w-2.5 bg-white/80'}`} />
          ))}
        </div>
        <IconButton label="Replay" onClick={replay}>
          <RotateCcw size={20} />
        </IconButton>
      </header>

      <div className="no-scrollbar flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-5">
        {page === -1 || !shown ? (
          <div className="flex w-full animate-pop flex-col items-center gap-3 text-center">
            <StoryScene scene={{ ...story.pages[0]?.scene, word: undefined }} store={store} loroPose={isSpeaking ? 'hello' : undefined} />
            <span className="text-5xl">{story.emoji}</span>
            <h1 className="text-3xl font-bold">{story.title}</h1>
          </div>
        ) : reward ? (
          <div className="flex w-full animate-pop flex-col items-center gap-3 text-center">
            <StoryScene scene={{ ...lastScene, word: undefined }} store={store} loroPose="sing" />
            <h1 className="text-3xl font-bold">{t('storyDone')}</h1>
            {reward.starsEarned > 0 && <p className="font-display text-2xl font-bold text-sun-dark">⭐ {t('plusStars', { n: reward.starsEarned })}</p>}
          </div>
        ) : (
          <div key={page} className="w-full animate-rise space-y-3">
            <StoryScene
              scene={shown.scene}
              word={shown.word ? artKey(shown.targetWord) : undefined}
              imageUrl={shown.imageUrl}
              emoji={shown.emoji}
              revealed={phase === 'revealed'}
              loroPose={pose}
              store={store}
            />
            <div className="sticker p-4">
              <StoryText store={store} page={shown} revealed={phase === 'revealed'} />
            </div>
          </div>
        )}
      </div>

      <div className="relative shrink-0 px-4 pb-6">
        {bubble && bubble !== shown?.before && bubble !== shown?.after && (
          <Caption store={store} text={bubble} className="mx-auto mb-3 w-fit max-w-full text-[15px]" tail="top" />
        )}
        {reward ? (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="white" size="lg" onClick={() => navigate('/home')}>
              {t('backHome')}
            </Button>
            <Button variant="grape" size="lg" onClick={() => navigate('/stories')}>
              {t('storyTime')}
            </Button>
          </div>
        ) : (phase === 'waiting' || phase === 'listening') && shown?.word ? (
          <div className="flex flex-col items-center gap-1">
            {recognition.supported ? (
              <button
                type="button"
                onClick={phase === 'listening' ? () => recognition.stop() : listen}
                className={`btn-3d h-24 w-24 rounded-full text-white ${phase === 'listening' ? 'bg-coral [--btn-shadow:var(--color-coral-dark)]' : 'bg-grape [--btn-shadow:var(--color-grape-dark)]'}`}
                aria-label={t('sayWord')}
              >
                {phase === 'listening' ? <Square size={34} className="fill-white" /> : <Mic size={42} />}
              </button>
            ) : (
              <Button variant="grape" size="lg" onClick={listen}>
                <Check size={20} /> {t('iSaidIt')}
              </Button>
            )}
            <p className="font-display font-semibold text-ink-soft">{phase === 'listening' ? recognition.interim || t('listening') : t('sayWord')}</p>
          </div>
        ) : (
          <p className="text-center font-display font-semibold text-ink-soft">{t('storyListen')}</p>
        )}
      </div>
    </div>
  );
}

/** Page text with karaoke highlight; the word slot is a blank until the child says it. */
function StoryText({ store, page, revealed }) {
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const render = (text) => {
    if (!text) return null;
    const live = snap.speaking && snap.text === text;
    return text.split(/\s+/).map((w, i) => (
      <span key={i} className={`inline-block transition-all duration-150 ${live && i === snap.index ? '-translate-y-0.5 text-grape' : ''}`}>
        {w}&nbsp;
      </span>
    ));
  };
  return (
    <p className="text-center font-display text-2xl font-semibold leading-snug text-ink">
      {render(page.before)}
      {page.word && (
        <span
          className={`mx-1 inline-block rounded-xl px-2 align-middle font-bold ${
            revealed ? 'animate-pop bg-leaf text-white' : 'min-w-20 border-b-4 border-dashed border-grape/50 text-transparent'
          }`}
        >
          {revealed ? page.word : '…'}
        </span>
      )}
      {page.after && <> {render(page.after)}</>}
    </p>
  );
}
