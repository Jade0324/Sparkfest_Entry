import { useNavigate, useParams } from 'react-router-dom';
import { Wand2 } from 'lucide-react';
import { api } from '../lib/api';
import { categoryName } from '../lib/i18n';
import useAsync from '../hooks/useAsync';
import useStartSession from '../hooks/useStartSession';
import { useApp } from '../context/AppContext';
import { Button, ErrorState, LoadingLoro, Screen, Scroll, StatusPill, TopBar, WordArt } from '../components/ui';
import { artKey } from '../art/registry';
import { topicStyle } from '../lib/topics';

export default function Words() {
  const { category } = useParams();
  const navigate = useNavigate();
  const { childId, lang, t } = useApp();
  const { start, starting, error: startError } = useStartSession();
  const { data, error, loading, reload } = useAsync(
    async (signal) => {
      const [page, dictionary] = await Promise.all([
        api.exercises.list({ category, lang }, { signal }),
        api.children.dictionary(childId, lang, { signal }),
      ]);
      const byId = Object.fromEntries(dictionary.entries.map((e) => [e.exerciseId, e]));
      return page.content.map((ex) => ({ ex, entry: byId[ex.id] }));
    },
    [category, childId, lang],
  );

  const style = topicStyle(category);
  const from = `/learn/${encodeURIComponent(category)}`;

  // "Practise 3": words that still need work first
  const practiceThree = () => {
    const rank = { LEARNING: 0, NEW: 1, MASTERED: 2 };
    const ids = [...data]
      .sort((a, b) => (rank[a.entry?.status] ?? 1) - (rank[b.entry?.status] ?? 1))
      .slice(0, 3)
      .map((w) => w.ex.id);
    start({ exerciseIds: ids, key: 'topic', from });
  };

  return (
    <Screen>
      <TopBar
        title={categoryName(lang, category)}
        onBack={() => navigate('/learn')}
        right={<span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${style.tile} text-2xl`}>{style.emoji}</span>}
      />
      <Scroll className="pt-1">
        {loading && <LoadingLoro />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data && (
          <>
            <Button variant="loro" size="lg" className="mb-5 w-full" onClick={practiceThree} disabled={Boolean(starting)}>
              <Wand2 size={20} /> {starting === 'topic' ? t('loading') : t('practiceTopic', { topic: categoryName(lang, category) })}
            </Button>
            {startError && <p className="-mt-3 mb-3 text-center text-sm font-semibold text-coral">{startError.message}</p>}
            <p className="mb-2 px-1 font-display font-semibold text-ink-soft">{t('pickWord')}</p>
            <div className="grid grid-cols-2 gap-4">
              {data.map(({ ex, entry }, i) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => start({ exerciseIds: [ex.id], key: ex.id, from })}
                  disabled={Boolean(starting)}
                  className="btn-3d sticker animate-rise relative flex-col gap-1 px-3 pb-3 pt-3 [--btn-shadow:rgba(27,37,80,0.12)]"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <WordArt word={artKey(ex)} imageUrl={ex.levels[0]?.imageUrl} emoji={ex.emoji} size={86} />
                  <span className="text-xl font-bold">{ex.word}</span>
                  {lang === 'TL' && <span className="-mt-1 text-xs font-semibold text-ink-soft">{ex.targetWord}</span>}
                  <StatusPill status={entry?.status ?? 'NEW'} />
                  {starting === ex.id && (
                    <span className="absolute inset-0 flex items-center justify-center rounded-[1.75rem] bg-white/80 font-display font-semibold text-loro">
                      {t('loading')}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </Scroll>
    </Screen>
  );
}
