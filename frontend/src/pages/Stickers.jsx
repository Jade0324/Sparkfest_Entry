import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Lock } from 'lucide-react';
import { api } from '../lib/api';
import { categoryName, themeName } from '../lib/i18n';
import { THEMES } from '../lib/themes';
import useAsync from '../hooks/useAsync';
import useSound, { useMusic } from '../hooks/useSound';
import { useApp } from '../context/AppContext';
import { Card, ErrorState, LoadingLoro, Loro, ProgressBar, Screen, Scroll, TopBar, WordArt } from '../components/ui';
import { artKey } from '../art/registry';
import { Backdrop } from '../art/Backdrop';
import { loadColourings } from '../lib/colouring';

/** Sticker book (one sticker per mastered word) and LORO's nest (scenes unlocked with stars). */
export default function Stickers() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'nest' ? 'nest' : 'stickers';
  const { childId, child, setChild, lang, t } = useApp();
  const sfx = useSound();
  useMusic();
  const [saving, setSaving] = useState(null);
  const { data, error, loading, reload } = useAsync(
    async (signal) => {
      const [dictionary, dashboard] = await Promise.all([
        api.children.dictionary(childId, lang, { signal }),
        api.children.dashboard(childId, { signal }),
      ]);
      return { dictionary, stars: dashboard.totalStars };
    },
    [childId, lang],
  );

  const chooseTheme = async (key) => {
    sfx('sticker');
    setSaving(key);
    try {
      setChild(await api.children.settings(childId, { theme: key }));
    } finally {
      setSaving(null);
    }
  };

  const colourings = useMemo(() => loadColourings(childId), [childId]);
  const entries = data?.dictionary.entries ?? [];
  const mastered = entries.filter((e) => e.status === 'MASTERED').length;
  const byCategory = entries.reduce((m, e) => ((m[e.category] ??= []).push(e), m), {});

  return (
    <Screen>
      <TopBar title={tab === 'nest' ? t('loroNest') : t('stickerBook')} onBack={() => navigate('/home')} />
      <div className="mx-5 mb-3 grid shrink-0 grid-cols-2 gap-2 rounded-2xl bg-white p-1.5">
        {[
          ['stickers', `🌟 ${t('stickers')}`],
          ['nest', `🪺 ${t('loroNest')}`],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setParams(key === 'nest' ? { tab: 'nest' } : {})}
            className={`rounded-xl py-2 font-display font-semibold transition-colors ${tab === key ? 'bg-loro text-white' : 'text-ink-soft'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <Scroll className="space-y-4">
        {loading && <LoadingLoro />}
        {error && <ErrorState error={error} onRetry={reload} />}

        {data && tab === 'stickers' && (
          <>
            <Card className="flex items-center gap-3 p-4">
              <Loro pose="cheer" size={64} />
              <div className="flex-1">
                <p className="font-display text-lg font-bold">{t('stickersCount', { n: mastered, total: entries.length })}</p>
                <ProgressBar value={(mastered / Math.max(entries.length, 1)) * 100} color="bg-sun" className="mt-1" />
              </div>
            </Card>
            {Object.entries(byCategory).map(([category, list]) => (
              <div key={category}>
                <h2 className="mb-2 px-1 text-lg font-bold">{categoryName(lang, category)}</h2>
                <div className="grid grid-cols-3 gap-3">
                  {list.map((e, i) => {
                    const got = e.status === 'MASTERED';
                    return (
                      <div
                        key={e.exerciseId}
                        title={got ? e.word : t('stickerLocked')}
                        className={`flex aspect-square flex-col items-center justify-center rounded-[1.6rem] border-4 p-1 ${
                          got ? 'sticker-peel border-white bg-white shadow-[0_6px_0_0_rgba(27,37,80,0.12)]' : 'border-dashed border-ink/15 bg-ink/5'
                        }`}
                        style={got ? { '--tilt': `${((i % 3) - 1) * 4}deg`, animationDelay: `${i * 50}ms` } : undefined}
                      >
                        <div className={got ? '' : 'opacity-25 grayscale'}>
                          <WordArt word={artKey(e)} imageUrl={e.imageUrl} emoji={e.emoji} size={58} fills={colourings[artKey(e)]} />
                        </div>
                        <span className={`mt-0.5 max-w-full truncate font-display text-xs font-bold ${got ? 'text-ink' : 'text-ink/30'}`}>
                          {got ? e.word : '?'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </>
        )}

        {data && tab === 'nest' && (
          <>
            <Card className="flex items-center gap-3 p-4">
              <span className="text-4xl">⭐</span>
              <div className="flex-1">
                <p className="font-display text-2xl font-bold">{data.stars}</p>
                <p className="text-sm font-semibold text-ink-soft">{t('nestHint')}</p>
              </div>
            </Card>
            <div className="grid grid-cols-2 gap-3">
              {THEMES.map((th) => {
                const unlocked = data.stars >= th.stars;
                const chosen = (child.theme ?? 'meadow') === th.key;
                return (
                  <button
                    key={th.key}
                    type="button"
                    disabled={!unlocked || chosen || saving}
                    onClick={() => chooseTheme(th.key)}
                    className={`relative flex aspect-[4/5] flex-col items-center justify-end overflow-hidden rounded-[1.75rem] border-4 p-3 text-center transition-transform ${
                      chosen ? 'border-leaf' : 'border-white'
                    } ${unlocked ? 'active:scale-95' : ''}`}
                    style={{ background: th.bg }}
                  >
                    <span className={`art ${unlocked ? 'm-alive' : 'm-still'} absolute inset-0`}>
                      <Backdrop name={th.key} className={`h-full w-full ${unlocked ? '' : 'opacity-40 grayscale'}`} />
                    </span>
                    {unlocked && <Loro pose={chosen ? 'perch' : 'idle'} size={70} className="relative mb-1" />}
                    {!unlocked && <Lock size={36} className="relative mb-6 text-ink/40" />}
                    <span className="relative rounded-full bg-white/85 px-3 font-display text-sm font-bold text-ink">{themeName(lang, th.key)}</span>
                    <span className="relative mt-0.5 rounded-full bg-white/85 px-2 font-display text-xs font-semibold text-ink-soft">
                      {chosen ? (
                        <span className="inline-flex items-center gap-1 text-leaf-dark">
                          <Check size={13} strokeWidth={3} /> {t('chosen')}
                        </span>
                      ) : unlocked ? (
                        t('choose')
                      ) : (
                        t('unlockAt', { n: th.stars })
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </Scroll>
    </Screen>
  );
}
