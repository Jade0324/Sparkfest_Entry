import { useMemo, useState } from 'react';
import { ChevronDown, Lightbulb, Mic, Volume2 } from 'lucide-react';
import { api } from '../lib/api';
import { categoryName } from '../lib/i18n';
import useAsync from '../hooks/useAsync';
import useLoro from '../hooks/useLoro';
import useStartSession from '../hooks/useStartSession';
import { useApp } from '../context/AppContext';
import {
  Button, Card, ErrorState, LoadingLoro, Loro, Screen, Scroll, SpeechBubble, StatusPill, WordArt,
} from '../components/ui';
import { artKey } from '../art/registry';

const FILTERS = [
  { key: 'all', label: 'all', match: () => true },
  { key: 'practice', label: 'needsPractice', match: (e) => e.status === 'LEARNING' && e.priority !== 'LOW' },
  { key: 'learning', label: 'learning', match: (e) => e.status === 'LEARNING' },
  { key: 'mastered', label: 'mastered', match: (e) => e.status === 'MASTERED' },
  { key: 'new', label: 'newWords', match: (e) => e.status === 'NEW' },
];

const scoreColor = (s) => (s == null ? 'text-ink/30' : s >= 80 ? 'text-leaf-dark' : s >= 60 ? 'text-mango-dark' : 'text-coral-dark');

export default function WordBook() {
  const { childId, lang, t } = useApp();
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const { speak } = useLoro();
  const { start, starting } = useStartSession();
  const { data, error, loading, reload } = useAsync((signal) => api.children.dictionary(childId, lang, { signal }), [childId, lang]);

  const entries = useMemo(() => {
    if (!data) return [];
    const f = FILTERS.find((x) => x.key === filter) ?? FILTERS[0];
    return data.entries.filter(f.match);
  }, [data, filter]);

  return (
    <Screen>
      <div className="flex shrink-0 items-end gap-2 px-5 pt-6">
        <h1 className="flex-1 text-3xl font-bold">{t('wordBook')}</h1>
        <Loro pose="perch" size={74} />
      </div>

      <Scroll className="pt-3">
        {loading && <LoadingLoro />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data && (
          <>
            <div className="mb-4 grid grid-cols-3 gap-2 text-center">
              {[
                { n: data.masteredWords, label: t('mastered'), cls: 'bg-leaf text-white [--s:var(--color-leaf-dark)]' },
                { n: data.learningWords, label: t('learning'), cls: 'bg-mango text-white [--s:var(--color-mango-dark)]' },
                { n: data.totalWords - data.practicedWords, label: t('newWords'), cls: 'bg-loro text-white [--s:var(--color-loro-dark)]' },
              ].map((s) => (
                <div key={s.label} className={`rounded-3xl py-3 shadow-[0_5px_0_0_var(--s)] ${s.cls}`}>
                  <p className="font-display text-3xl font-bold">{s.n}</p>
                  <p className="font-display text-xs font-semibold opacity-90">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`shrink-0 rounded-full px-4 py-2 font-display text-sm font-semibold transition-colors ${
                    filter === f.key ? 'bg-ink text-white' : 'border-2 border-ink/10 bg-white text-ink-soft'
                  }`}
                >
                  {t(f.label)}
                </button>
              ))}
            </div>

            {entries.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-8">
                <Loro pose="sleep" size={130} />
                <SpeechBubble tail="top">{t('noWordsYet')}</SpeechBubble>
              </div>
            ) : (
              <div className="space-y-3">
                {entries.map((e) => {
                  const expanded = open === e.exerciseId;
                  return (
                    <Card key={e.exerciseId} className="overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpen(expanded ? null : e.exerciseId)}
                        className="flex w-full items-center gap-3 px-3 py-3 text-left"
                        aria-expanded={expanded}
                      >
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-cloud">
                          <WordArt word={artKey(e)} imageUrl={e.imageUrl} emoji={e.emoji} size={48} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-display text-xl font-bold">{e.word}</span>
                          <span className="text-xs font-semibold text-ink-soft">
                            {categoryName(lang, e.category)}
                            {e.attemptCount > 0 && ` · ${t('attempts', { n: e.attemptCount })}`}
                          </span>
                        </span>
                        <span className="flex flex-col items-end gap-1">
                          <StatusPill status={e.status} />
                          {e.latestScore != null && (
                            <span className={`font-display text-lg font-bold ${scoreColor(e.latestScore)}`}>
                              {Math.round(e.latestScore)}%
                            </span>
                          )}
                        </span>
                        <ChevronDown size={20} className={`shrink-0 text-ink-soft transition-transform ${expanded ? 'rotate-180' : ''}`} />
                      </button>

                      {expanded && (
                        <div className="animate-rise space-y-3 border-t-2 border-ink/5 px-3 pb-4 pt-3">
                          <div className="space-y-2">
                            {e.levels.map((l) => (
                              <div key={l.level} className="flex items-center gap-3 rounded-2xl bg-cloud/70 px-3 py-2">
                                <span
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold ${
                                    l.passed ? 'bg-leaf text-white' : l.attempts ? 'bg-mango-light text-mango-dark' : 'bg-white text-ink/30'
                                  }`}
                                >
                                  {l.passed ? '✓' : l.level}
                                </span>
                                <span className="min-w-0 flex-1 truncate font-display font-semibold">{l.text}</span>
                                <button
                                  type="button"
                                  aria-label={t('hearIt')}
                                  onClick={() => speak(l.text, { slow: true })}
                                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-loro"
                                >
                                  <Volume2 size={16} />
                                </button>
                                <span className={`w-11 text-right font-display font-bold ${scoreColor(l.bestScore)}`}>
                                  {l.bestScore != null ? `${Math.round(l.bestScore)}%` : '—'}
                                </span>
                              </div>
                            ))}
                          </div>

                          {e.latestFeedback && (
                            <div className="flex gap-2">
                              <Loro pose="talk" size={48} className="shrink-0" />
                              <div className="flex-1 rounded-2xl bg-loro-light px-3 py-2">
                                <p className="font-display text-xs font-bold uppercase tracking-wider text-loro-dark">{t('loroSays')}</p>
                                <p className="text-sm font-semibold">{e.latestFeedback}</p>
                                {e.latestTip && (
                                  <p className="mt-1 flex items-start gap-1 text-xs font-semibold text-ink-soft">
                                    <Lightbulb size={14} className="mt-0.5 shrink-0 text-sun-dark" /> {e.latestTip}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}

                          <Button
                            variant={e.status === 'MASTERED' ? 'white' : 'loro'}
                            className="w-full"
                            disabled={Boolean(starting)}
                            onClick={() => start({ exerciseIds: [e.exerciseId], key: e.exerciseId, from: '/words' })}
                          >
                            <Mic size={18} /> {starting === e.exerciseId ? t('loading') : t('practice')}
                          </Button>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </Scroll>
    </Screen>
  );
}
