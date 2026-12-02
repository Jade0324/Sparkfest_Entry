import { Flame, Star, Target, Trophy } from 'lucide-react';
import { api } from '../lib/api';
import { categoryName } from '../lib/i18n';
import useAsync from '../hooks/useAsync';
import { useApp } from '../context/AppContext';
import { Avatar, Card, ErrorState, LoadingLoro, Loro, ProgressBar, Screen, Scroll, Stars } from '../components/ui';
import { topicStyle } from '../lib/topics';

function WeekChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.attempts));
  return (
    <div className="flex h-36 items-end justify-between gap-2">
      {days.map((d, i) => {
        const h = (d.attempts / max) * 100;
        const passedH = d.attempts ? (d.passed / d.attempts) * 100 : 0;
        const today = i === days.length - 1;
        return (
          <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
            <span className="font-display text-xs font-bold text-ink-soft">{d.attempts || ''}</span>
            <div className="flex h-24 w-full items-end">
              <div
                className="relative w-full overflow-hidden rounded-xl bg-loro-light transition-[height] duration-700"
                style={{ height: `${Math.max(h, d.attempts ? 10 : 4)}%` }}
                title={`${d.passed}/${d.attempts}`}
              >
                <div className="absolute inset-x-0 bottom-0 bg-loro" style={{ height: `${passedH}%` }} />
              </div>
            </div>
            <span className={`font-display text-xs font-semibold ${today ? 'text-loro' : 'text-ink-soft'}`}>{d.dayLabel.slice(0, 2)}</span>
          </div>
        );
      })}
    </div>
  );
}

function TrendChart({ points }) {
  if (points.length < 2) {
    return <p className="py-6 text-center text-sm font-semibold text-ink-soft">—</p>;
  }
  const W = 300;
  const H = 110;
  const pad = 12;
  const xs = (i) => pad + (i * (W - pad * 2)) / (points.length - 1);
  const ys = (v) => H - pad - (Math.max(0, Math.min(100, v)) / 100) * (H - pad * 2);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(p.score)}`).join(' ');
  const area = `${path} L${xs(points.length - 1)},${H - pad} L${xs(0)},${H - pad} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-32 w-full" role="img" aria-label="Score trend">
      <line x1={pad} x2={W - pad} y1={ys(70)} y2={ys(70)} stroke="var(--color-leaf)" strokeDasharray="5 5" strokeWidth="2" opacity="0.6" />
      <path d={area} fill="var(--color-grape)" opacity="0.12" />
      <path d={path} fill="none" stroke="var(--color-grape)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={p.sessionId} cx={xs(i)} cy={ys(p.score)} r="6" fill="white" stroke="var(--color-grape)" strokeWidth="3" />
      ))}
    </svg>
  );
}

export default function Progress() {
  const { childId, child, lang, t } = useApp();
  const { data, error, loading, reload } = useAsync((signal) => api.children.dashboard(childId, { signal }), [childId]);

  return (
    <Screen>
      <div className="flex shrink-0 items-center gap-3 px-5 pt-6">
        <Avatar avatar={child.avatar} size={52} />
        <div className="flex-1">
          <h1 className="text-3xl font-bold leading-tight">{t('progress')}</h1>
          <p className="font-semibold text-ink-soft">{child.name}</p>
        </div>
        <Loro pose="fly" size={76} />
      </div>

      <Scroll className="space-y-4 pt-4">
        {loading && <LoadingLoro />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Trophy, value: data.tier.name, label: `${data.wordsMastered} ${t('mastered').toLowerCase()}`, cls: 'bg-grape [--s:var(--color-grape-dark)]' },
                { icon: Star, value: data.totalStars, label: t('stars'), cls: 'bg-sun text-ink! [--s:var(--color-sun-dark)]' },
                { icon: Flame, value: data.currentStreak, label: `${t('bestStreak')}: ${data.bestStreak}`, cls: 'bg-mango [--s:var(--color-mango-dark)]' },
                { icon: Target, value: data.overallAccuracy != null ? `${Math.round(data.overallAccuracy)}%` : '—', label: `${t('passRate')}: ${data.passRate != null ? Math.round(data.passRate) : 0}%`, cls: 'bg-leaf [--s:var(--color-leaf-dark)]' },
              ].map(({ icon: Icon, value, label, cls }) => (
                <div key={label} className={`rounded-3xl p-4 text-white shadow-[0_6px_0_0_var(--s)] ${cls}`}>
                  <Icon size={22} />
                  <p className="mt-1 truncate font-display text-2xl font-bold">{value}</p>
                  <p className="truncate font-display text-xs font-semibold opacity-90">{label}</p>
                </div>
              ))}
            </div>

            <Card className="p-4">
              <h2 className="mb-2 text-lg font-bold">{t('attemptsWeek')}</h2>
              <WeekChart days={data.weeklyActivity} />
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">{t('accuracyTrend')}</h2>
                <span className="font-display text-xs font-semibold text-leaf-dark">- - 70%</span>
              </div>
              <TrendChart points={data.accuracyTrend} />
            </Card>

            <Card className="space-y-3 p-4">
              <h2 className="text-lg font-bold">{t('byTopic')}</h2>
              {data.categories.map((c, i) => {
                const s = topicStyle(c.category, i);
                return (
                  <div key={c.category}>
                    <div className="mb-1 flex items-center justify-between font-display font-semibold">
                      <span>
                        {s.emoji} {categoryName(lang, c.category)}
                      </span>
                      <span className="text-sm text-ink-soft">
                        ⭐ {c.mastered}/{c.total}
                      </span>
                    </div>
                    <ProgressBar value={(c.mastered / Math.max(c.total, 1)) * 100} color={s.tile} />
                  </div>
                );
              })}
            </Card>

            {data.recentSessions.length > 0 && (
              <Card className="divide-y-2 divide-ink/5 px-4 py-1">
                {data.recentSessions.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 py-3">
                    <span className="text-2xl">{s.mode === 'SMART' ? '🪄' : s.emoji || '📖'}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display font-semibold">{s.title}</p>
                      <p className="text-xs font-semibold text-ink-soft">
                        {new Date(s.startedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {s.attemptCount}{' '}
                        {t('attempts', { n: '' }).trim()}
                      </p>
                    </div>
                    {s.status === 'COMPLETED' ? <Stars count={s.stars} size={16} /> : <span className="text-xs text-ink-soft">…</span>}
                  </div>
                ))}
              </Card>
            )}
          </>
        )}
      </Scroll>
    </Screen>
  );
}
