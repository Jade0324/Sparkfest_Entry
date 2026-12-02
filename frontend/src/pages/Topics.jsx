import { useNavigate } from 'react-router-dom';
import { BookOpen, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { categoryName } from '../lib/i18n';
import useAsync from '../hooks/useAsync';
import useSound, { useMusic } from '../hooks/useSound';
import { useApp } from '../context/AppContext';
import { topicStyle } from '../lib/topics';
import { ErrorState, LoadingLoro, Loro, ProgressBar, SpeechBubble } from '../components/ui';
import Island from '../art/Island';
import { artKey } from '../art/registry';

/** The adventure map: each topic is an island on a sea path; LORO sails to the next one to explore. */
export default function Topics() {
  const navigate = useNavigate();
  const { childId, lang, t } = useApp();
  const sfx = useSound();
  useMusic();
  const { data, error, loading, reload } = useAsync(
    async (signal) => {
      const [categories, dictionary, stories] = await Promise.all([
        api.exercises.categories({ signal }),
        api.children.dictionary(childId, lang, { signal }),
        api.children.stories(childId, lang, { signal }),
      ]);
      return { categories, dictionary, stories };
    },
    [childId, lang],
  );

  const masteredIn = (category) =>
    data.dictionary.entries.filter((e) => e.category === category && e.status === 'MASTERED').length;
  // LORO waits at the first island that isn't finished yet
  const current = data?.categories.findIndex((c) => masteredIn(c.category) < c.wordCount) ?? 0;

  const go = (path) => {
    sfx('tap');
    navigate(path);
  };

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[linear-gradient(180deg,#bfe6ff_0%,#8fd3ff_45%,#5bbcf5_100%)]">
      {/* Waves */}
      <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(ellipse_at_center,white_0_2px,transparent_3px)] [background-size:34px_22px]" />

      <div className="relative flex shrink-0 items-end gap-1 px-5 pt-6">
        <div className="flex-1 text-ink">
          <h1 className="text-3xl font-bold">{t('islandMap')}</h1>
          <p className="font-semibold text-ink-soft">{t('mapHint')}</p>
        </div>
        <Loro pose="fly" size={84} float />
      </div>

      <div className="no-scrollbar relative flex-1 overflow-y-auto px-5 pb-32 pt-2">
        {loading && <LoadingLoro />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data && data.categories.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-10">
            <Loro pose="sleep" size={140} />
            <SpeechBubble tail="top">No topics yet — the exercise library is empty.</SpeechBubble>
          </div>
        )}
        {data && (
          <div className="relative">
            {/* dotted sea route */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
              <path d="M30 4 C 90 18, 90 30, 70 40 S 10 62, 30 72 S 90 88, 70 98" fill="none" stroke="white" strokeWidth="0.9" strokeDasharray="2.5 2.5" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 4 }} />
            </svg>
            {data.categories.map(({ category, wordCount }, i) => {
              const s = topicStyle(category, i);
              const mastered = masteredIn(category);
              const story = data.stories.find((st) => st.category === category);
              const left = i % 2 === 0;
              const done = mastered >= wordCount && wordCount > 0;
              return (
                <div key={category} className={`relative mb-6 flex animate-rise ${left ? 'justify-start' : 'justify-end'}`} style={{ animationDelay: `${i * 90}ms` }}>
                  <div className="relative w-[78%]">
                    {i === current && (
                      <div className={`absolute -top-8 z-10 ${left ? '-right-4' : '-left-4'} animate-[boat-bob_2.4s_ease-in-out_infinite]`}>
                        <div className="relative">
                          <span className="text-5xl">⛵</span>
                          <Loro pose="head" size={34} className="absolute -top-3 left-3" />
                        </div>
                      </div>
                    )}
                    <div className="rounded-[2.5rem] bg-[#f6e3a8] p-2 shadow-[0_8px_0_0_#d9bf73]">
                      <button type="button" onClick={() => go(`/learn/${encodeURIComponent(category)}`)} className="-mt-2 block w-full" aria-hidden tabIndex={-1}>
                        <Island
                          done={done}
                          words={data.dictionary.entries
                            .filter((e) => e.category === category && artKey(e))
                            .map((e) => ({ key: artKey(e), found: e.status === 'MASTERED' }))
                            .sort((a, b) => Number(b.found) - Number(a.found))}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => go(`/learn/${encodeURIComponent(category)}`)}
                        className={`btn-3d w-full flex-col items-stretch gap-0 overflow-hidden rounded-[2rem] p-0 text-left text-white ${s.tile}`}
                        style={{ '--btn-shadow': s.shadow }}
                      >
                        <div className="flex items-center gap-3 px-4 pt-3">
                          <div className="flex-1">
                            <p className="text-2xl font-bold leading-tight">{categoryName(lang, category)}</p>
                            <p className="text-xs font-semibold opacity-90">
                              {t('words', { n: wordCount })} · ⭐ {mastered}
                            </p>
                          </div>
                          {done && <span className="text-3xl">🏁</span>}
                        </div>
                        <div className="px-4 pb-3 pt-2">
                          <ProgressBar value={(mastered / Math.max(wordCount, 1)) * 100} color="bg-white" track="bg-white/25" height="h-2.5" />
                          <span className="mt-2 inline-flex items-center gap-1 font-display text-sm font-bold">
                            <Sparkles size={15} /> {t('practice')}
                          </span>
                        </div>
                      </button>
                      {story && (
                        <button
                          type="button"
                          onClick={() => go(`/stories/${story.id}`)}
                          className="mt-2 flex w-full items-center gap-2 rounded-[1.5rem] bg-white/85 px-4 py-2 text-left font-display font-semibold text-ink"
                        >
                          <BookOpen size={18} className="text-grape" />
                          <span className="flex-1 truncate">{story.title}</span>
                          <span>{story.completed ? '⭐' : story.emoji}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
