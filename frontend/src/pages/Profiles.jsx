import { useNavigate } from 'react-router-dom';
import { Pencil, Plus } from 'lucide-react';
import { api } from '../lib/api';
import useAsync from '../hooks/useAsync';
import { useApp } from '../context/AppContext';
import { Avatar, ErrorState, LoadingLoro, Loro, Screen, SpeechBubble } from '../components/ui';

export default function Profiles() {
  const navigate = useNavigate();
  const { setChildId, t } = useApp();
  const { data: children, error, loading, reload } = useAsync((signal) => api.children.list({ signal }), []);

  const pick = (id) => {
    setChildId(id);
    navigate('/home');
  };

  return (
    <Screen>
      <div className="flex items-end gap-2 px-5 pt-8">
        <Loro pose="wave" size={96} />
        <SpeechBubble className="mb-6 flex-1 text-lg">{t('whoIsPracticing')}</SpeechBubble>
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-10 pt-4">
        {loading && <LoadingLoro />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {!loading && !error && (
          <div className="grid grid-cols-2 gap-4">
            {children.map((c, i) => (
              <div key={c.id} className="relative animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
                <button
                  type="button"
                  onClick={() => pick(c.id)}
                  className="btn-3d sticker flex w-full flex-col items-center gap-2 px-3 pb-4 pt-5 [--btn-shadow:rgba(27,37,80,0.12)]"
                >
                  <Avatar avatar={c.avatar} size={78} />
                  <span className="max-w-full truncate text-xl font-bold">{c.name}</span>
                  <span className="text-xs font-semibold text-ink-soft">
                    {c.age ? `${c.age} yrs · ` : ''}
                    {c.language === 'TL' ? 'Tagalog' : 'English'}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`${t('editProfile')} ${c.name}`}
                  onClick={() => navigate(`/profiles/${c.id}/edit`)}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-cloud text-ink-soft hover:text-ink"
                >
                  <Pencil size={15} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => navigate('/profiles/new')}
              className="flex min-h-[170px] flex-col items-center justify-center gap-2 rounded-[1.75rem] border-[3px] border-dashed border-loro/40 bg-white/60 text-loro transition-colors hover:bg-white"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-loro text-white shadow-[0_5px_0_0_var(--color-loro-dark)]">
                <Plus size={30} strokeWidth={3} />
              </span>
              <span className="font-display text-lg font-semibold">{t('addChild')}</span>
            </button>
          </div>
        )}
      </div>
    </Screen>
  );
}
