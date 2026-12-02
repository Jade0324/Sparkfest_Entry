import { useNavigate } from 'react-router-dom';
import { Button, Loro, SpeechBubble } from '../components/ui';
import { useApp } from '../context/AppContext';

const LETTERS = [
  { ch: 'L', color: 'text-loro', rot: '-rotate-6' },
  { ch: 'O', color: 'text-mango', rot: 'rotate-3' },
  { ch: 'R', color: 'text-coral', rot: '-rotate-3' },
  { ch: 'O', color: 'text-leaf', rot: 'rotate-6' },
];

export default function Welcome() {
  const navigate = useNavigate();
  const { t } = useApp();

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-loro text-white">
      {/* playful background blobs */}
      <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/10" />
      <div className="absolute -right-16 top-[52%] h-32 w-32 rounded-full bg-sun" />
      <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-leaf" />
      <div className="absolute bottom-44 right-8 h-14 w-14 rotate-12 rounded-2xl bg-coral" />
      <div className="absolute left-8 top-24 h-6 w-6 rounded-full bg-mango" />

      <div className="relative flex flex-1 flex-col items-center justify-center px-7 pt-10">
        <div className="mb-2 flex items-end gap-1 rounded-[2rem] bg-white px-6 py-3 shadow-[0_8px_0_0_var(--color-loro-dark)]">
          {LETTERS.map((l, i) => (
            <span
              key={i}
              className={`inline-block animate-pop font-display text-6xl font-bold ${l.color} ${l.rot}`}
              style={{ animationDelay: `${i * 90}ms` }}
            >
              {l.ch}
            </span>
          ))}
        </div>
        <p className="mb-8 text-center font-display text-lg font-medium tracking-wide text-loro-light">{t('appTagline')}</p>

        <div className="relative flex w-full flex-col items-center">
          <SpeechBubble tail="bottom" className="mb-5 max-w-[290px] text-center text-ink">
            {t('welcomeLine')}
          </SpeechBubble>
          <Loro pose="hello" size={210} float />
        </div>
      </div>

      <div className="relative px-6 pb-10">
        <Button variant="sun" size="xl" className="w-full text-2xl" onClick={() => navigate('/profiles')}>
          {t('letsGo')} 🚀
        </Button>
      </div>
    </div>
  );
}
