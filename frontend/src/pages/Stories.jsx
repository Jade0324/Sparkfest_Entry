import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { categoryName } from '../lib/i18n';
import useAsync from '../hooks/useAsync';
import useSound, { useMusic } from '../hooks/useSound';
import { useApp } from '../context/AppContext';
import { ErrorState, LoadingLoro, Loro, Screen, Scroll, TopBar } from '../components/ui';

const COVERS = ['bg-grape [--btn-shadow:var(--color-grape-dark)]', 'bg-coral [--btn-shadow:var(--color-coral-dark)]', 'bg-loro [--btn-shadow:var(--color-loro-dark)]'];

export default function Stories() {
  const navigate = useNavigate();
  const { childId, lang, t } = useApp();
  const sfx = useSound();
  useMusic();
  const { data, error, loading, reload } = useAsync((signal) => api.children.stories(childId, lang, { signal }), [childId, lang]);

  return (
    <Screen>
      <TopBar title={t('storyTime')} onBack={() => navigate('/home')} right={<Loro pose="perch" size={56} />} />
      <Scroll className="space-y-4 pt-2">
        {loading && <LoadingLoro />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data?.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              sfx('page');
              navigate(`/stories/${s.id}`, { state: { from: '/stories' } });
            }}
            className={`btn-3d w-full animate-rise items-center gap-4 p-4 text-left text-white ${COVERS[i % COVERS.length]}`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white/20 text-5xl">{s.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-xl font-bold leading-tight">{s.title}</span>
              <span className="mt-1 block text-sm font-semibold opacity-85">
                {categoryName(lang, s.category)} · {s.pages.filter((p) => p.word).length} {t('words', { n: '' }).trim()}
              </span>
              <span className="mt-1.5 flex gap-1 text-xl">
                {s.pages.filter((p) => p.word).map((p, j) => (
                  <span key={j}>{p.emoji}</span>
                ))}
              </span>
            </span>
            {s.completed && <span className="text-3xl">⭐</span>}
          </button>
        ))}
      </Scroll>
    </Screen>
  );
}
