import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, Gift, ShieldCheck, Settings2, Sparkles, Star, Trophy, Wand2 } from 'lucide-react';
import { api } from '../lib/api';
import { loroLine } from '../lib/i18n';
import useAsync from '../hooks/useAsync';
import useLoro, { unlockAudio } from '../hooks/useLoro';
import useSound, { useMusic } from '../hooks/useSound';
import useStartSession from '../hooks/useStartSession';
import { useApp } from '../context/AppContext';
import {
  Avatar, Button, Card, Confetti, ErrorState, LoadingLoro, Loro, ProgressBar, Screen, Scroll, Stars,
} from '../components/ui';
import { Art } from '../art/WordPicture';
import { Caption, TalkingLoro } from '../components/voice';

const TIER_COLORS = ['bg-leaf', 'bg-loro', 'bg-grape', 'bg-mango'];

export default function Home() {
  const navigate = useNavigate();
  const { child, childId, t } = useApp();
  const { data, error, loading, reload } = useAsync((signal) => api.children.dashboard(childId, { signal }), [childId]);
  const { start, starting, error: startError } = useStartSession();
  const { speak, store, isSpeaking } = useLoro();
  const sfx = useSound();
  const [bubble, setBubble] = useState(null);
  const [chest, setChest] = useState(null);
  useMusic(!isSpeaking);

  const greet = async () => {
    unlockAudio();
    sfx('squawk');
    const line = loroLine(child.language, 'tap');
    setBubble(line);
    await speak(line);
  };

  const openChest = async () => {
    try {
      const r = await api.children.claimQuest(childId);
      sfx('chest');
      setChest(r);
      const line = `${t('plusStars', { n: r.starsEarned })} ⭐`;
      setBubble(line);
      reload();
    } catch {
      /* not finished yet */
    }
  };

  return (
    <Screen>
      {chest && <Confetti key={chest.totalStars} pieces={50} />}
      {/* Header */}
      <header className="flex shrink-0 items-center gap-3 px-5 pb-2 pt-5">
        <button type="button" onClick={() => navigate('/profiles')} aria-label="Switch profile">
          <Avatar avatar={child.avatar} size={48} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-semibold leading-none text-ink-soft">{t('hello')}</p>
          <h1 className="truncate text-2xl font-bold leading-tight">{child.name}</h1>
        </div>
        {data && (
          <>
            <span className="flex items-center gap-1 rounded-full bg-mango-light px-2.5 py-1.5 font-display font-bold text-mango-dark" title={t('dayStreak')}>
              <Flame size={18} className={data.practicedToday ? 'fill-mango text-mango' : ''} />
              {data.currentStreak}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-sun-light px-2.5 py-1.5 font-display font-bold text-sun-dark" title={t('stars')}>
              <Star size={18} className="fill-sun text-sun-dark" />
              {data.totalStars}
            </span>
          </>
        )}
        <Link to="/settings" aria-label={t('settings')} className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-white">
          <Settings2 size={22} />
        </Link>
      </header>

      <Scroll className="space-y-5 pt-2">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-[2rem] bg-loro px-5 pb-5 pt-4 text-white shadow-[0_8px_0_0_var(--color-loro-dark)]">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
          <div className="absolute -bottom-12 left-24 h-32 w-32 rounded-full bg-sun/20" />
          <div className="relative flex items-center gap-2">
            <TalkingLoro store={store} pose={isSpeaking ? 'talk' : chest ? 'cheer' : 'idle-anim'} size={150} onClick={greet} className="-my-4 -ml-5" />
            <Caption store={store} text={bubble ?? t('readyToPractice')} className="flex-1 text-ink" />
          </div>
          <Button
            variant="sun"
            size="lg"
            className="relative mt-3 w-full flex-col gap-0 py-3.5"
            onClick={() => start({ key: 'smart' })}
            disabled={Boolean(starting)}
          >
            <span className="flex items-center gap-2 text-xl">
              <Wand2 size={22} /> {starting === 'smart' ? t('loading') : t('practiceForMe')}
            </span>
            <span className="text-xs font-medium opacity-75">{t('practiceForMeSub')}</span>
          </Button>
          <Button variant="white" className="relative mt-3 w-full" onClick={() => navigate('/learn')}>
            <Sparkles size={18} className="text-mango" /> {t('pickTopic')}
          </Button>
          {startError && <p className="relative mt-2 text-center text-sm font-semibold text-sun-light">{startError.message}</p>}
        </div>

        {loading && <LoadingLoro />}
        {error && <ErrorState error={error} onRetry={reload} />}

        {data && (
          <>
            {child.aiConsent == null && (
              <Link to="/parents" className="sticker flex items-center gap-3 border-grape/30 bg-grape-light p-4">
                <ShieldCheck size={30} className="shrink-0 text-grape" />
                <div className="flex-1">
                  <p className="font-display font-bold text-grape-dark">{t('needGrownUp')}</p>
                  <p className="text-xs font-semibold text-ink-soft">{t('needGrownUpSub')}</p>
                </div>
              </Link>
            )}

            {/* Today: goal ring + daily quest */}
            {data.today && <TodayCard today={data.today} t={t} onOpenChest={openChest} />}

            {/* Fun corners */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { to: '/stories', emoji: '📖', label: t('storyTime'), cls: 'bg-grape [--btn-shadow:var(--color-grape-dark)]' },
                { to: '/stickers', emoji: '🌟', label: t('stickerBook'), cls: 'bg-mango [--btn-shadow:var(--color-mango-dark)]' },
                { to: '/stickers?tab=nest', emoji: '🪺', label: t('loroNest'), cls: 'bg-leaf [--btn-shadow:var(--color-leaf-dark)]' },
              ].map((x) => (
                <button key={x.to} type="button" onClick={() => { sfx('tap'); navigate(x.to); }} className={`btn-3d flex-col gap-1 py-3 text-white ${x.cls}`}>
                  <span className="text-3xl">{x.emoji}</span>
                  <span className="text-center text-xs font-bold leading-tight">{x.label}</span>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { to: '/play/scene', art: ['cat', 'house'], label: t('makeScene'), cls: 'bg-loro [--btn-shadow:var(--color-loro-dark)]' },
                { to: '/play/colour', art: ['apple', 'grapes'], label: t('colouring'), cls: 'bg-coral [--btn-shadow:var(--color-coral-dark)]' },
              ].map((x) => (
                <button key={x.to} type="button" onClick={() => { sfx('tap'); navigate(x.to); }} className={`btn-3d gap-1 py-2 pl-2 pr-3 text-white ${x.cls}`}>
                  <span className="flex shrink-0 -space-x-3 rounded-2xl bg-white/90 p-1">
                    {x.art.map((k) => (
                      <Art key={k} k={k} size={34} motion="alive" />
                    ))}
                  </span>
                  <span className="flex-1 text-left text-sm font-bold leading-tight">{x.label}</span>
                </button>
              ))}
            </div>

            {/* This week */}
            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-bold">{t('thisWeek')}</h2>
                <span className="font-display text-sm font-semibold text-mango-dark">
                  🔥 {data.currentStreak} {t('dayStreak')}
                </span>
              </div>
              <div className="flex justify-between">
                {data.weeklyActivity.map((d, i) => {
                  const active = d.attempts > 0;
                  const today = i === data.weeklyActivity.length - 1;
                  return (
                    <div key={d.date} className="flex flex-col items-center gap-1.5">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-2xl font-display text-lg font-bold ${
                          active
                            ? 'bg-mango text-white shadow-[0_4px_0_0_var(--color-mango-dark)]'
                            : today
                              ? 'border-2 border-dashed border-mango/60 text-mango'
                              : 'bg-ink/5 text-ink/25'
                        }`}
                      >
                        {active ? '✓' : '·'}
                      </div>
                      <span className={`font-display text-xs font-semibold ${today ? 'text-mango-dark' : 'text-ink-soft'}`}>
                        {d.dayLabel.slice(0, 2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Tier journey */}
            <Card className="p-4">
              <div className="mb-3 flex items-center gap-3">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${TIER_COLORS[(data.tier.level - 1) % 4]} text-white shadow-[0_4px_0_0_rgba(27,37,80,0.2)]`}>
                  <Trophy size={24} />
                </div>
                <div className="flex-1">
                  <p className="font-display text-xs font-semibold uppercase tracking-wider text-ink-soft">{t('yourJourney')}</p>
                  <h2 className="text-xl font-bold">{data.tier.name}</h2>
                </div>
                <span className="font-display text-sm font-bold text-leaf-dark">{t('masteredOf', { n: data.wordsMastered })}</span>
              </div>
              <ProgressBar value={data.tier.progressPct} color={TIER_COLORS[data.tier.level % 4]} />
              <p className="mt-2 text-sm font-semibold text-ink-soft">
                {data.tier.nextName
                  ? t('toNextTier', { n: data.tier.nextUnlockAt - data.tier.masteredWords, tier: data.tier.nextName })
                  : t('topTier')}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  { n: data.wordsMastered, label: t('mastered'), cls: 'bg-leaf-light text-leaf-dark' },
                  { n: data.wordsPracticed - data.wordsMastered, label: t('learning'), cls: 'bg-mango-light text-mango-dark' },
                  { n: data.totalWords - data.wordsPracticed, label: t('newWords'), cls: 'bg-cloud text-loro-dark' },
                ].map((s) => (
                  <div key={s.label} className={`rounded-2xl py-2 ${s.cls}`}>
                    <p className="font-display text-2xl font-bold">{s.n}</p>
                    <p className="font-display text-xs font-semibold">{s.label}</p>
                  </div>
                ))}
              </div>
            </Card>

            {/* Recent */}
            <div>
              <h2 className="mb-2 px-1 text-lg font-bold">{t('recent')}</h2>
              {data.recentSessions.length === 0 ? (
                <Card className="flex items-center gap-3 p-4">
                  <Loro pose="perch" size={64} />
                  <p className="text-sm font-semibold text-ink-soft">{t('noSessionsYet')}</p>
                </Card>
              ) : (
                <div className="space-y-2.5">
                  {data.recentSessions.map((s) => (
                    <Card key={s.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cloud text-3xl">
                        {s.mode === 'SMART' ? '🪄' : s.emoji || '📖'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-lg font-semibold">{s.title}</p>
                        <p className="text-xs font-semibold text-ink-soft">
                          {new Date(s.startedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          {s.status === 'IN_PROGRESS' ? ' · …' : s.totalScore != null ? ` · ${Math.round(s.totalScore)}%` : ''}
                        </p>
                      </div>
                      {s.status === 'COMPLETED' && <Stars count={s.stars} size={18} />}
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </Scroll>
    </Screen>
  );
}

function GoalRing({ value, goal, size = 76 }) {
  const r = size / 2 - 7;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, value / Math.max(goal, 1));
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="9" className="stroke-leaf-light" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth="9"
        strokeLinecap="round"
        className="stroke-leaf transition-[stroke-dashoffset] duration-1000"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
      />
    </svg>
  );
}

function TodayCard({ today, t, onOpenChest }) {
  const q = today.quest;
  return (
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <div className="relative">
          <GoalRing value={today.wordsPracticed} goal={today.goalWords} />
          <span className="absolute inset-0 flex items-center justify-center font-display text-xl font-bold">
            {today.goalReached ? '🎉' : `${today.wordsPracticed}/${today.goalWords}`}
          </span>
        </div>
        <div className="flex-1">
          <p className="font-display text-xs font-semibold uppercase tracking-wider text-ink-soft">{t('todayGoal')}</p>
          <p className="font-display text-lg font-bold leading-tight">
            {today.goalReached ? t('goalDone') : t('goalWords', { n: today.wordsPracticed, goal: today.goalWords })}
          </p>
        </div>
      </div>
      <div className="mt-4 rounded-2xl bg-mango-light/70 p-3">
        <div className="flex items-center gap-3">
          <span className={`text-4xl ${q.complete && !q.claimed ? 'chest-bounce' : ''}`}>{q.claimed ? '🎁' : '🧰'}</span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-xs font-semibold uppercase tracking-wider text-mango-dark">{t('dailyQuest')}</p>
            <p className="font-display font-bold leading-tight">{q.claimed ? t('questClaimed') : t(`quest${q.kind}`, { n: q.target })}</p>
            {!q.claimed && <ProgressBar value={(q.progress / q.target) * 100} color="bg-mango" className="mt-1.5" height="h-2.5" />}
          </div>
        </div>
        {q.complete && !q.claimed && (
          <Button variant="mango" className="mt-3 w-full" onClick={onOpenChest}>
            <Gift size={18} /> {t('openChest')}
          </Button>
        )}
      </div>
    </Card>
  );
}
