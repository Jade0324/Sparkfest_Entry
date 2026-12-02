import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, Flame, Gift, Lightbulb, Mic, RotateCcw, Square, Volume2, X } from 'lucide-react';
import { api } from '../lib/api';
import { loroLine, loroLineVariants, loroWord, translate } from '../lib/i18n';
import { themeFor } from '../lib/themes';
import { artKey, rasterFor } from '../art/registry';
import { Backdrop } from '../art/Backdrop';
import useLoro, { unlockAudio } from '../hooks/useLoro';
import useSpeechRecognition from '../hooks/useSpeechRecognition';
import useAudioRecorder from '../hooks/useAudioRecorder';
import useSound from '../hooks/useSound';
import { useApp } from '../context/AppContext';
import {
  Button, Confetti, ErrorState, IconButton, LoadingLoro, Loro, Modal, ProgressBar, Screen, Stars, WordArt,
} from '../components/ui';
import { Caption, MicMeter, TalkingLoro } from '../components/voice';

const LEVEL_KEYS = ['levelWord', 'levelPhrase', 'levelSentence'];
const LEVEL_COLORS = [
  { chip: 'bg-loro text-white', soft: 'bg-loro-light/85', ring: 'ring-loro' },
  { chip: 'bg-grape text-white', soft: 'bg-grape-light/85', ring: 'ring-grape' },
  { chip: 'bg-leaf text-white', soft: 'bg-leaf-light/85', ring: 'ring-leaf' },
];
const PASS_POSES = ['cheer', 'laugh', 'thumbsup', 'wow'];
const LISTEN_TIMEOUT_MS = 8000;

/** The parts LORO breaks a target into when the child is stuck. */
function partsFor(exercise, level, text) {
  if (level === 1) {
    const parts = (exercise.syllables || text).split('·').map((p) => p.trim()).filter(Boolean);
    return parts.length > 1 ? parts : [text, text];
  }
  return text.split(/\s+/).filter(Boolean);
}

export default function Session() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const backTo = location.state?.from ?? '/home';
  const { child, childId } = useApp();
  const sfx = useSound();

  const [session, setSession] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [exIndex, setExIndex] = useState(0);
  const [level, setLevel] = useState(1);
  const [phase, setPhase] = useState('loading'); // intro|prompt|ready|listening|thinking|result|finishing|summary
  const [introDone, setIntroDone] = useState(false);
  const [bubble, setBubble] = useState('');
  const [result, setResult] = useState(null);
  const [resultPose, setResultPose] = useState('cheer');
  const [levelResults, setLevelResults] = useState({});
  const [misses, setMisses] = useState({});
  const [hint, setHint] = useState(null); // { line, parts } while LORO breaks a word into parts
  const [myClip, setMyClip] = useState(null);
  const [tapPose, setTapPose] = useState(null);
  const [summary, setSummary] = useState(null);
  const [confetti, setConfetti] = useState(0);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [sleepy, setSleepy] = useState(false);
  const [lastWord, setLastWord] = useState(false); // "one more word" after the daily limit
  const [notice, setNotice] = useState('');

  const lang = session?.language ?? child?.language ?? 'EN';
  const t = useCallback((k, v) => translate(lang, k, v), [lang]);
  const locale = session?.speechLocale ?? 'en-US';
  const theme = themeFor(child?.theme);
  const aiAllowed = child?.aiConsent === true;

  const { speak, prefetch, cancel, wait, isSpeaking, store } = useLoro(lang);
  const recognition = useSpeechRecognition(locale);
  const recorder = useAudioRecorder();
  const runRef = useRef(0); // bumps to cancel any in-flight LORO sequence
  const manualStopRef = useRef(null);
  const clipRef = useRef(null);
  const bumpRun = useCallback(() => {
    runRef.current += 1;
  }, []);

  const exercises = session?.exercises ?? [];
  const exercise = exercises[exIndex]?.exercise;
  const lv = exercise?.levels?.[level - 1];
  const stepKey = `${exIndex}-${level}`;

  /** Speak a line and show it as LORO's subtitle. Returns false if superseded. */
  const say = useCallback(
    async (text, run, opts) => {
      if (runRef.current !== run) return false;
      setBubble(text);
      await speak(text, opts);
      return runRef.current === run;
    },
    [speak],
  );

  // ── Load (+ today's limit) ──────────────────────────────
  useEffect(() => {
    let alive = true;
    api.sessions
      .get(sessionId)
      .then((s) => {
        if (!alive) return;
        s.exercises.sort((a, b) => a.sequenceOrder - b.sequenceOrder);
        setSession(s);
        if (s.status === 'COMPLETED' || s.status === 'CANCELLED') {
          navigate(backTo, { replace: true });
          return;
        }
        // Resume where the child left off
        const done = new Set(s.attempts.filter((a) => a.passed).map((a) => `${a.exerciseId}-${a.level}`));
        const firstOpen = s.exercises.flatMap((se, i) => [1, 2, 3].map((l) => ({ i, l, id: se.exercise.id })))
          .find(({ id, l }) => !done.has(`${id}-${l}`));
        if (firstOpen && s.attempts.length > 0) {
          setExIndex(firstOpen.i);
          setLevel(firstOpen.l);
        }
        setPhase('intro');
      })
      .catch((e) => alive && setLoadError(e));
    api.children.today(childId).then((d) => alive && d.overLimit && setSleepy(true)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [sessionId, childId, navigate, backTo]);

  // ── A. Intro (once): greet the child by name ────────────
  useEffect(() => {
    if (!session || introDone || sleepy) return;
    const run = ++runRef.current;
    const first = exercise;
    prefetch([first?.levels[level - 1]?.prompt, loroLine(lang, 'canYouSay', { target: first?.levels[0]?.text })]);
    (async () => {
      await wait(450);
      const resumed = session.attempts.length > 0;
      const line = loroLine(lang, resumed ? 'welcomeBack' : 'introName', { name: child.name });
      if (await say(line, run)) setIntroDone(true);
    })();
    return bumpRun;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, introDone, sleepy]);

  // ── B. Prompt for each (word, level) ────────────────────
  useEffect(() => {
    if (!session || !introDone || !lv) return;
    const run = ++runRef.current;
    setResult(null);
    setHint(null);
    setMyClip(null);
    setPhase('prompt');
    // warm up the next level's lines while LORO talks
    const nextLv = exercise.levels[level] ?? exercises[exIndex + 1]?.exercise?.levels?.[0];
    if (nextLv) prefetch([nextLv.prompt, nextLv.text]);
    (async () => {
      let ok;
      if (level === 1) {
        ok = await say(lv.prompt, run);
        if (ok) {
          await wait(300);
          ok = await say(loroLine(lang, 'canYouSay', { target: lv.text }), run, { slow: true });
        }
      } else {
        ok = (await say(`${loroLine(lang, level === 2 ? 'toPhrase' : 'toSentence')} ${lv.prompt}`, run))
          && (await say(lv.text, run, { slow: true }));
      }
      if (ok) {
        setPhase('ready');
        setBubble(t('tapToSpeak'));
      }
    })();
    return bumpRun;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, introDone, exIndex, level]);

  // ── C. Listen → evaluate → react ────────────────────────
  const listen = async () => {
    if (!exercise || phase === 'listening' || phase === 'thinking') return;
    unlockAudio();
    cancel(); // kids may tap while LORO talks — let them
    sfx('mic-on');
    const run = ++runRef.current;
    setNotice('');
    setResult(null);
    setHint(null);
    setPhase('listening');
    setBubble(t('listening'));

    // Always record locally so the child can hear themselves; it's only uploaded
    // when a grown-up allowed AI listening or the voice diary.
    let recording = false;
    if (recorder.supported) {
      try {
        await recorder.start();
        recording = true;
      } catch {
        if (!recognition.supported) setNotice(t('micBlocked'));
      }
    }

    let transcript = '';
    if (recognition.supported) {
      transcript = (await Promise.race([recognition.listen(), wait(LISTEN_TIMEOUT_MS).then(() => {
        recognition.stop();
        return null;
      })])) ?? '';
    } else if (recording) {
      await Promise.race([new Promise((r) => (manualStopRef.current = r)), wait(LISTEN_TIMEOUT_MS)]);
    }
    const audio = recording ? await recorder.stop() : null;
    if (runRef.current !== run) return;
    setMyClip(audio?.url ?? null);

    const upload = audio && (aiAllowed || child.voiceDiary || !recognition.supported);
    if (!transcript && !(upload && aiAllowed)) {
      setResult({ noSpeech: true });
      setPhase('result');
      setResultPose('listen');
      if (!transcript && !recognition.supported && !aiAllowed) setNotice(t('needGrownUpSub'));
      await say(loroLine(lang, 'didntHear'), run);
      return;
    }

    setPhase('thinking');
    setBubble(t('loroThinking'));
    let attempt;
    try {
      attempt = await api.sessions.attempt(session.id, {
        exerciseId: exercise.id,
        level,
        transcript: transcript || undefined,
        audioBase64: upload ? audio.base64 : undefined,
        audioMimeType: upload ? audio.mimeType : undefined,
        evaluate: aiAllowed,
      });
    } catch (e) {
      if (runRef.current !== run) return;
      setNotice(e.message);
      setPhase('ready');
      setBubble(t('tapToSpeak'));
      return;
    }
    if (runRef.current !== run) return;

    setResult(attempt);
    setLevelResults((prev) => ({ ...prev, [stepKey]: prev[stepKey]?.passed ? prev[stepKey] : attempt }));
    setPhase('result');

    if (attempt.passed) {
      sfx('correct');
      setResultPose(PASS_POSES[Math.floor(Math.random() * PASS_POSES.length)]);
      setConfetti((c) => c + 1);
      const perfect = attempt.accuracyScore >= 90;
      if (!(await say(loroLine(lang, perfect ? 'perfect' : 'correct'), run))) return;
      if (attempt.aiFeedback) await say(attempt.aiFeedback, run);
      return;
    }

    // Not yet: a gentle ladder of help
    sfx('try-again');
    const miss = (misses[stepKey] ?? 0) + 1;
    setMisses((m) => ({ ...m, [stepKey]: miss }));
    setResultPose('curious');
    if (miss === 1) {
      const line = attempt.aiFeedback || loroLine(lang, 'incorrect');
      if (!(await say(line, run))) return;
      await wait(250);
      await say(lv.text, run, { slow: true });
    } else if (miss === 2) {
      const parts = partsFor(exercise, level, lv.text);
      if (!(await say(loroLine(lang, 'hintParts'), run))) return;
      const line = `${parts.join('… ')}!`;
      setHint({ line, parts });
      await wait(200);
      if (!(await say(line, run, { slow: true }))) return;
      await wait(200);
      await say(loroLine(lang, 'yourTurn'), run);
    } else {
      sfx('star');
      setResultPose('thumbsup');
      await say(loroLine(lang, 'effort'), run);
    }
  };

  const stopListening = () => {
    if (recognition.supported) recognition.stop();
    manualStopRef.current?.();
  };

  const hearTarget = async () => {
    unlockAudio();
    const run = ++runRef.current;
    const prevPhase = phase;
    await say(lv.text, run, { slow: true });
    if (runRef.current === run && prevPhase === 'ready') setBubble(t('tapToSpeak'));
  };

  const hearMyself = () => {
    if (!myClip) return;
    cancel();
    clipRef.current?.pause();
    clipRef.current = new Audio(myClip);
    clipRef.current.play().catch(() => {});
  };

  /** Tapping LORO: a little reaction, to make him feel alive. */
  const tapLoro = async () => {
    if (!(phase === 'ready' || phase === 'result') || isSpeaking) return;
    unlockAudio();
    sfx(Math.random() > 0.5 ? 'giggle' : 'squawk');
    const run = ++runRef.current;
    setTapPose(Math.random() > 0.5 ? 'laugh' : 'wave');
    const prevBubble = bubble;
    await say(loroLine(lang, 'tap'), run);
    setTapPose(null);
    if (runRef.current === run) setBubble(prevBubble);
  };

  const tryAgain = () => {
    runRef.current++;
    cancel();
    sfx('tap');
    setResult(null);
    setPhase('ready');
    setBubble(hint ? hint.line : t('tapToSpeak'));
  };

  const next = async () => {
    runRef.current++;
    cancel();
    if (level < 3) {
      sfx('level-up');
      setLevel(level + 1);
    } else if (exIndex + 1 < exercises.length && !lastWord) {
      sfx('level-up');
      setExIndex(exIndex + 1);
      setLevel(1);
    } else {
      await finish();
    }
  };

  const finish = async () => {
    const run = ++runRef.current;
    setPhase('finishing');
    try {
      const s = await api.sessions.complete(session.id);
      const today = await api.children.today(childId).catch(() => null);
      setSummary({ ...s, today });
      setPhase('summary');
      sfx('fanfare');
      if (s.stars >= 2) setConfetti((c) => c + 1);
      const n = Object.keys(levelResults).length ? new Set(Object.keys(levelResults).map((k) => k.split('-')[0])).size : exercises.length;
      if (!(await say(loroLine(lang, 'done', { n, words: loroWord(lang, n) }), run))) return;
      if (s.newlyMastered?.length) {
        sfx('sticker');
        if (!(await say(loroLine(lang, 'newSticker'), run))) return;
      }
      if (today?.quest?.complete && !today.quest.claimed) await say(loroLine(lang, 'questDone'), run);
    } catch (e) {
      setNotice(e.message);
      setPhase('result');
    }
  };

  const leave = async () => {
    runRef.current++;
    cancel();
    recorder.close();
    if (phase !== 'summary') await api.sessions.cancel(session.id).catch(() => {});
    navigate(backTo);
  };

  // Daily limit reached: LORO yawns and suggests a rest (the child can do one more word).
  useEffect(() => {
    if (!sleepy || !session) return;
    const run = ++runRef.current;
    sfx('yawn');
    say(loroLine(lang, 'sleepy'), run);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleepy, session]);

  const oneMoreWord = () => {
    runRef.current++;
    cancel();
    setSleepy(false);
    setLastWord(true);
  };

  // ── Derived UI ──────────────────────────────────────────
  const totalSteps = exercises.length * 3;
  const doneSteps = exIndex * 3 + (level - 1) + (result?.passed ? 1 : 0);
  const effort = !result?.passed && (misses[stepKey] ?? 0) >= 3;
  const pose = useMemo(() => {
    if (sleepy) return 'sleep';
    if (tapPose) return tapPose;
    if (phase === 'intro') return 'hello';
    if (phase === 'listening') return 'listen';
    if (phase === 'thinking' || phase === 'finishing') return 'think';
    if (phase === 'result') return result?.passed ? resultPose : result?.noSpeech ? 'listen' : resultPose;
    if (phase === 'summary') return summary?.stars === 3 ? 'sing' : 'cheer';
    if (isSpeaking) return 'talk';
    return 'idle-anim';
  }, [sleepy, tapPose, phase, result, resultPose, summary, isSpeaking]);

  // Warm up LORO's reaction lines once
  useEffect(() => {
    if (!session) return;
    prefetch(['correct', 'perfect', 'incorrect', 'hintParts', 'yourTurn', 'effort'].flatMap((k) => loroLineVariants(lang, k)));
  }, [session, lang, prefetch]);

  if (loadError) {
    return (
      <Screen>
        <ErrorState error={loadError} onRetry={() => navigate(backTo)} />
      </Screen>
    );
  }
  if (!session || !exercise) {
    return (
      <Screen>
        <LoadingLoro />
      </Screen>
    );
  }

  if (phase === 'summary' && summary) {
    return (
      <Summary
        summary={summary}
        session={session}
        levelResults={levelResults}
        pose={pose}
        bubble={bubble}
        store={store}
        confetti={confetti}
        childId={childId}
        t={t}
        sfx={sfx}
        onHome={() => navigate('/home')}
        onMore={() => navigate(backTo === '/home' ? '/learn' : backTo)}
      />
    );
  }

  const color = LEVEL_COLORS[level - 1];
  const busy = phase === 'thinking' || phase === 'finishing';
  const canTalk = phase === 'ready' || phase === 'prompt' || (phase === 'result' && result?.noSpeech);

  return (
    <div className="relative flex h-full flex-col overflow-hidden" style={{ background: theme.bg }}>
      <ThemeDecor theme={theme} />
      {confetti > 0 && result?.passed && <Confetti key={confetti} />}

      {/* Top: exit + progress */}
      <header className="relative flex shrink-0 items-center gap-3 px-5 pt-5">
        <IconButton label={t('leave')} onClick={() => setLeaveOpen(true)}>
          <X size={22} strokeWidth={3} />
        </IconButton>
        <div className="flex-1">
          <ProgressBar value={(doneSteps / totalSteps) * 100} color="bg-leaf" track="bg-white/70" height="h-4" />
        </div>
        <span className="font-display text-sm font-bold text-ink-soft">
          {exIndex + 1}/{exercises.length}
        </span>
      </header>

      {/* Level chips */}
      <div className="relative flex shrink-0 justify-center gap-2 px-5 pt-3">
        {LEVEL_KEYS.map((key, i) => {
          const l = i + 1;
          const passed = levelResults[`${exIndex}-${l}`]?.passed;
          const active = l === level;
          return (
            <span
              key={key}
              className={`flex items-center gap-1 rounded-full px-3 py-1.5 font-display text-sm font-semibold transition-all ${
                active ? `${LEVEL_COLORS[i].chip} scale-105 shadow-[0_3px_0_0_rgba(27,37,80,0.2)]` : passed || l < level ? 'bg-leaf-light text-leaf-dark' : 'bg-white/80 text-ink/30'
              }`}
            >
              {passed || l < level ? <Check size={14} strokeWidth={3.5} /> : <span>{l}</span>}
              {t(key)}
            </span>
          );
        })}
      </div>

      {/* Stage */}
      <div className="no-scrollbar relative flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 pb-3 pt-3">
        <div key={stepKey} className={`relative flex animate-rise flex-col items-center rounded-[2rem] ${color.soft} px-4 pb-4 pt-3 backdrop-blur-sm`}>
          <p className="text-center font-display text-base font-semibold text-ink-soft">{lv.prompt}</p>
          <WordArt
            word={artKey(exercise)}
            level={level - 1}
            imageUrl={rasterFor(exercise.levels, level - 1)}
            emoji={exercise.emoji}
            size={156}
            cheer={phase === 'result' && result?.passed}
            className="my-1"
          />
          <p className="font-display text-sm font-semibold uppercase tracking-wider text-ink-soft/80">{t('sayThis')}</p>
          {hint ? (
            <HintParts store={store} hint={hint} />
          ) : (
            <TargetText store={store} text={lv.text} />
          )}
          <button
            type="button"
            onClick={hearTarget}
            disabled={busy || phase === 'listening'}
            className="btn-3d absolute right-3 top-3 h-11 w-11 bg-white text-loro [--btn-shadow:rgba(27,37,80,0.15)]"
            aria-label={t('hearIt')}
          >
            <Volume2 size={22} />
          </button>
        </div>

        {/* Result card */}
        {phase === 'result' && result && !result.noSpeech && (
          <ResultCard result={result} effort={effort} t={t} myClip={myClip} onHearMe={hearMyself} onHearLoro={hearTarget} />
        )}
        {(notice || recognition.error === 'mic-blocked') && (
          <p className="text-center text-sm font-semibold text-coral">{notice || t('micBlocked')}</p>
        )}
        {!recognition.supported && !recorder.supported && (
          <p className="text-center text-sm font-semibold text-coral">{t('noSpeechSupport')}</p>
        )}
      </div>

      {/* LORO + controls */}
      <div className="relative shrink-0 px-4 pb-5">
        <div className="mb-2 flex items-end gap-1">
          <TalkingLoro store={store} pose={pose} size={96} onClick={tapLoro} className={phase === 'result' && result?.passed ? 'animate-wiggle' : ''} />
          {bubble && <Caption store={store} text={bubble} className="mb-4 max-h-28 flex-1 overflow-y-auto text-[15px]" />}
        </div>

        {phase === 'result' && !result?.noSpeech ? (
          <div className="flex gap-3">
            {!result?.passed && (
              <Button variant="white" size="lg" className="flex-1" onClick={tryAgain}>
                <RotateCcw size={20} /> {t('tryAgain')}
              </Button>
            )}
            <Button variant={result?.passed || effort ? 'leaf' : 'loro'} size="lg" className="flex-1" onClick={next}>
              {level < 3 ? t('nextLevel') : exIndex + 1 < exercises.length && !lastWord ? t('nextWord') : t('finish')}
              <ArrowRight size={20} strokeWidth={3} />
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <div className="relative flex items-center gap-4">
              {phase === 'listening' && <MicMeter getLevel={recorder.getLevel} className="absolute -left-20" />}
              <div className={`relative rounded-full ${phase === 'ready' ? 'animate-[pulse-soft_2s_ease-in-out_infinite]' : ''}`}>
                {phase === 'listening' && (
                  <>
                    <span className="absolute inset-0 animate-ring rounded-full bg-coral" />
                    <span className="absolute inset-0 animate-ring rounded-full bg-coral [animation-delay:0.5s]" />
                  </>
                )}
                <button
                  type="button"
                  onClick={phase === 'listening' ? stopListening : listen}
                  disabled={busy || (!canTalk && phase !== 'listening')}
                  aria-label={phase === 'listening' ? t('tapToStop') : t('tapToSpeak')}
                  className={`btn-3d relative h-24 w-24 rounded-full text-white ${
                    phase === 'listening'
                      ? 'bg-coral [--btn-shadow:var(--color-coral-dark)]'
                      : busy
                        ? 'bg-grape [--btn-shadow:var(--color-grape-dark)]'
                        : 'bg-loro [--btn-shadow:var(--color-loro-dark)]'
                  }`}
                >
                  {phase === 'listening' ? (
                    <Square size={34} className="fill-white" />
                  ) : busy ? (
                    <span className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <span key={i} className="h-3 w-3 animate-bounce rounded-full bg-white" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </span>
                  ) : (
                    <Mic size={42} strokeWidth={2.4} />
                  )}
                </button>
              </div>
              {phase === 'listening' && <MicMeter getLevel={recorder.getLevel} className="absolute -right-20 -scale-x-100" />}
            </div>
            <p className="min-h-6 font-display text-base font-semibold text-ink-soft">
              {phase === 'listening'
                ? recognition.interim || t('tapToStop')
                : busy
                  ? t('loroThinking')
                  : isSpeaking
                    ? t('loroSpeaking')
                    : t('tapToSpeak')}
            </p>
          </div>
        )}
      </div>

      <Modal open={leaveOpen} onClose={() => setLeaveOpen(false)}>
        <div className="mb-4 flex flex-col items-center gap-2">
          <Loro pose="curious" size={100} />
          <p className="text-center font-display text-xl font-semibold">{t('leaveSession')}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="white" onClick={leave}>
            {t('leave')}
          </Button>
          <Button variant="leaf" onClick={() => setLeaveOpen(false)}>
            {t('stay')}
          </Button>
        </div>
      </Modal>

      <Modal open={sleepy} onClose={() => {}}>
        <div className="mb-4 flex flex-col items-center gap-2 text-center">
          <TalkingLoro store={store} pose="sleep" size={130} />
          <p className="font-display text-2xl font-bold">{t('sleepyTitle')} 💤</p>
          <p className="text-sm font-semibold text-ink-soft">{t('sleepySub')}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="white" onClick={oneMoreWord}>
            {t('oneMore')}
          </Button>
          <Button variant="grape" onClick={leave}>
            {t('restNow')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

/** The child's nest scene, softly behind the practice screen. */
function ThemeDecor({ theme }) {
  return (
    <div className="art m-alive pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <Backdrop name={theme.key} className="absolute inset-0 h-full w-full opacity-45" />
    </div>
  );
}

/** The target, whose words light up while LORO says it. */
function TargetText({ store, text }) {
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const live = snap.speaking && snap.text === text;
  const words = text.split(/\s+/);
  return (
    <p className={`text-center font-display font-bold leading-tight text-ink ${text.length > 18 ? 'text-3xl' : 'text-5xl'}`}>
      {words.map((w, i) => (
        <span key={i} className={`inline-block transition-all duration-150 ${live && i === snap.index ? '-translate-y-1 scale-110 text-loro' : ''}`}>
          {w}
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </p>
  );
}

/** "Ba · na · na" chips that pop as LORO says each part. */
function HintParts({ store, hint }) {
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const live = snap.text === hint.line && snap.speaking;
  return (
    <div className="mt-1 flex flex-wrap justify-center gap-2">
      {hint.parts.map((p, i) => (
        <span
          key={i}
          className={`rounded-2xl px-3 py-1 font-display text-3xl font-bold transition-all duration-150 ${
            live && i === snap.index ? 'scale-115 bg-sun text-ink shadow-[0_4px_0_0_var(--color-sun-dark)]' : 'bg-white text-ink'
          }`}
        >
          {p}
        </span>
      ))}
    </div>
  );
}

function ResultCard({ result, effort, t, myClip, onHearMe, onHearLoro }) {
  const score = result.accuracyScore != null ? Math.round(result.accuracyScore) : null;
  const good = result.passed;
  return (
    <div
      className={`animate-pop rounded-[1.75rem] border-[3px] p-4 ${
        good ? 'border-leaf bg-leaf-light' : effort ? 'border-grape bg-grape-light' : 'border-mango bg-mango-light'
      } ${good || effort ? '' : 'animate-shake'}`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl font-display text-2xl font-bold text-white ${
            good ? 'bg-leaf shadow-[0_4px_0_0_var(--color-leaf-dark)]' : effort ? 'bg-grape shadow-[0_4px_0_0_var(--color-grape-dark)]' : 'bg-mango shadow-[0_4px_0_0_var(--color-mango-dark)]'
          }`}
        >
          {effort ? '💪' : (
            <>
              {score != null ? `${score}` : '?'}
              <span className="text-sm">%</span>
            </>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className={`font-display text-2xl font-bold ${good ? 'text-leaf-dark' : effort ? 'text-grape-dark' : 'text-mango-dark'}`}>
            {good ? t('greatJob') : effort ? t('effortBadge') : t('almost')}
          </p>
          {(result.transcript || result.heardText) && (
            <p className="truncate text-sm font-semibold text-ink-soft">
              {t('youSaid')}: “{result.heardText || result.transcript}”
            </p>
          )}
        </div>
      </div>
      {/* Hear yourself vs LORO */}
      {myClip && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={onHearMe} className="btn-3d gap-1.5 bg-white py-2 text-sm text-coral [--btn-shadow:rgba(27,37,80,0.12)]">
            <Volume2 size={16} /> {t('hearYou')}
          </button>
          <button type="button" onClick={onHearLoro} className="btn-3d gap-1.5 bg-white py-2 text-sm text-loro [--btn-shadow:rgba(27,37,80,0.12)]">
            <Loro pose="head" size={20} /> {t('hearLoro')}
          </button>
        </div>
      )}
      {result.aiFeedback && (
        <p className="mt-3 rounded-2xl bg-white/80 px-3 py-2 text-[15px] font-semibold leading-snug text-ink">
          <span className="mr-1 font-display text-loro">{t('loroSays')}:</span>
          {result.aiFeedback}
        </p>
      )}
      {result.aiTip && !good && (
        <p className="mt-2 flex items-start gap-2 rounded-2xl bg-white/80 px-3 py-2 text-sm font-semibold text-ink-soft">
          <Lightbulb size={18} className="mt-0.5 shrink-0 text-sun-dark" />
          {result.aiTip}
        </p>
      )}
    </div>
  );
}

function Summary({ summary, session, levelResults, pose, bubble, store, confetti, childId, t, sfx, onHome, onMore }) {
  const score = summary.totalScore != null ? Math.round(summary.totalScore) : null;
  const [quest, setQuest] = useState(summary.today?.quest ?? null);
  const [chest, setChest] = useState(null);
  const masteredSet = new Set(summary.newlyMastered ?? []);

  const openChest = async () => {
    try {
      const r = await api.children.claimQuest(childId);
      sfx('chest');
      setChest(r);
      setQuest((q) => ({ ...q, claimed: true }));
    } catch {
      /* already claimed or not done */
    }
  };

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-loro text-white">
      {(confetti > 0 || chest) && <Confetti key={`${confetti}-${chest ? 1 : 0}`} pieces={60} />}
      <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/10" />
      <div className="absolute -right-16 bottom-32 h-52 w-52 rounded-full bg-sun/20" />

      <div className="no-scrollbar relative flex flex-1 flex-col items-center overflow-y-auto px-5 pt-8">
        <h1 className="animate-pop text-center text-3xl font-bold">{t('sessionDone')}</h1>
        <Stars count={summary.stars} size={54} className="mt-3" />
        <div className="mt-2 flex items-end gap-1">
          <TalkingLoro store={store} pose={pose} size={140} float />
          {bubble && <Caption store={store} text={bubble} className="mb-10 max-w-[190px] text-sm text-ink" />}
        </div>

        <div className="mt-1 grid w-full grid-cols-2 gap-3">
          <div className="rounded-3xl bg-white/15 p-3 text-center">
            <p className="font-display text-4xl font-bold">{score != null ? `${score}%` : '—'}</p>
            <p className="font-display text-sm font-medium text-loro-light">Score</p>
          </div>
          <div className="rounded-3xl bg-white/15 p-3 text-center">
            <p className="flex items-center justify-center gap-1 font-display text-4xl font-bold">
              <Flame size={30} className="fill-mango text-mango" />
              {summary.currentStreak ?? 0}
            </p>
            <p className="font-display text-sm font-medium text-loro-light">{t('dayStreak')}</p>
          </div>
        </div>

        {/* New stickers peel in */}
        {summary.newlyMastered?.length > 0 && (
          <div className="mt-4 w-full rounded-3xl bg-sun p-4 text-ink shadow-[0_6px_0_0_var(--color-sun-dark)]">
            <p className="mb-2 font-display text-lg font-bold">✨ {t('newSticker')}</p>
            <div className="flex flex-wrap justify-center gap-3">
              {session.exercises
                .filter((se) => masteredSet.has(se.exercise.word) || masteredSet.has(se.exercise.targetWord))
                .map((se, i) => (
                  <div
                    key={se.exercise.id}
                    className="sticker-peel flex flex-col items-center rounded-3xl border-4 border-white bg-white p-2 shadow-[0_6px_0_0_rgba(27,37,80,0.15)]"
                    style={{ animationDelay: `${0.4 + i * 0.25}s`, '--tilt': `${i % 2 ? 6 : -6}deg` }}
                  >
                    <WordArt word={artKey(se.exercise)} imageUrl={se.exercise.levels[0]?.imageUrl} emoji={se.exercise.emoji} size={64} />
                    <span className="font-display text-sm font-bold">{se.exercise.word}</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Daily quest */}
        {quest && (
          <div className="mt-4 w-full rounded-3xl bg-white p-4 text-ink">
            <div className="flex items-center gap-3">
              <span className={`text-4xl ${quest.complete && !quest.claimed ? 'animate-wiggle' : ''}`}>{quest.claimed ? '🎁' : '🧰'}</span>
              <div className="flex-1">
                <p className="font-display text-xs font-semibold uppercase tracking-wider text-ink-soft">{t('dailyQuest')}</p>
                <p className="font-display font-bold leading-tight">{t(`quest${quest.kind}`, { n: quest.target })}</p>
                <ProgressBar value={(quest.progress / quest.target) * 100} color="bg-mango" className="mt-1.5" height="h-2.5" />
              </div>
            </div>
            {quest.complete && !quest.claimed && (
              <Button variant="mango" className="mt-3 w-full" onClick={openChest}>
                <Gift size={18} /> {t('openChest')}
              </Button>
            )}
            {chest && <p className="mt-2 animate-pop text-center font-display text-xl font-bold text-sun-dark">⭐ {t('plusStars', { n: chest.starsEarned })}</p>}
          </div>
        )}

        <div className="mt-4 w-full space-y-2 pb-4">
          {session.exercises.map((se, i) => (
            <div key={se.exercise.id} className="flex items-center gap-3 rounded-3xl bg-white px-3 py-2 text-ink">
              <WordArt word={artKey(se.exercise)} imageUrl={se.exercise.levels[0]?.imageUrl} emoji={se.exercise.emoji} size={44} />
              <span className="flex-1 font-display text-lg font-semibold">{se.exercise.word}</span>
              {[1, 2, 3].map((l) => {
                const r = levelResults[`${i}-${l}`];
                return (
                  <span
                    key={l}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl font-display text-xs font-bold ${
                      r?.passed ? 'bg-leaf text-white' : r ? 'bg-mango-light text-mango-dark' : 'bg-ink/5 text-ink/30'
                    }`}
                  >
                    {r?.accuracyScore != null ? Math.round(r.accuracyScore) : `L${l}`}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="relative grid shrink-0 grid-cols-2 gap-3 px-5 pb-6 pt-2">
        <Button variant="white" size="lg" onClick={onHome}>
          {t('backHome')}
        </Button>
        <Button variant="sun" size="lg" onClick={onMore}>
          {t('practiceMore')}
        </Button>
      </div>
    </div>
  );
}
