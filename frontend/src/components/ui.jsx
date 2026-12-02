import { useMemo } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, ChevronLeft, Home, LineChart, Sparkles, Star } from 'lucide-react';
import { avatarFor } from '../lib/avatars';
import WordPicture from '../art/WordPicture';
import { LORO_POSES } from './loroPoses';
import { useApp } from '../context/AppContext';

// ── LORO mascot ─────────────────────────────────────────────

/**
 * LORO in one of his poses: idle, hello, wave, talk, listen, think, cheer,
 * laugh, thumbsup, wow, curious, sing, sleep, fly, perch, search, dizzy, walk, side.
 * Animated variants: "idle-anim", "flap-anim".
 */
export function Loro({ pose = 'idle', size = 120, float = false, className = '', alt = 'LORO the parrot' }) {
  const src = LORO_POSES[pose] ?? LORO_POSES.idle;
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size }}
      className={`select-none object-contain drop-shadow-[0_6px_0_rgba(27,37,80,0.10)] ${float ? 'animate-float' : ''} ${className}`}
    />
  );
}

export function SpeechBubble({ children, className = '', tail = 'left' }) {
  const tailClass = {
    left: '-left-2 top-6 border-y-[10px] border-r-[12px] border-y-transparent border-r-white',
    bottom: 'left-1/2 -bottom-3 -translate-x-1/2 border-x-[10px] border-t-[12px] border-x-transparent border-t-white',
    top: 'left-1/2 -top-3 -translate-x-1/2 border-x-[10px] border-b-[12px] border-x-transparent border-b-white',
  }[tail];
  return (
    <div className={`relative animate-pop rounded-3xl bg-white px-4 py-3 font-display text-[15px] font-medium leading-snug text-ink shadow-[0_5px_0_0_rgba(27,37,80,0.08)] ${className}`}>
      <span className={`absolute h-0 w-0 ${tailClass}`} />
      {children}
    </div>
  );
}

// ── Buttons ─────────────────────────────────────────────────
const VARIANTS = {
  loro: 'bg-loro text-white [--btn-shadow:var(--color-loro-dark)]',
  sun: 'bg-sun text-ink [--btn-shadow:var(--color-sun-dark)]',
  mango: 'bg-mango text-white [--btn-shadow:var(--color-mango-dark)]',
  leaf: 'bg-leaf text-white [--btn-shadow:var(--color-leaf-dark)]',
  coral: 'bg-coral text-white [--btn-shadow:var(--color-coral-dark)]',
  grape: 'bg-grape text-white [--btn-shadow:var(--color-grape-dark)]',
  white: 'bg-white text-ink border-2 border-ink/10 [--btn-shadow:rgba(27,37,80,0.12)]',
  ghost: 'bg-transparent text-ink-soft shadow-none! active:translate-y-0!',
};
const SIZES = {
  sm: 'px-3.5 py-2 text-sm',
  md: 'px-5 py-3 text-base',
  lg: 'px-6 py-4 text-lg',
  xl: 'px-7 py-5 text-xl',
};

export function Button({ variant = 'loro', size = 'md', className = '', children, ...props }) {
  return (
    <button type="button" className={`btn-3d ${VARIANTS[variant]} ${SIZES[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function IconButton({ label, className = '', children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`btn-3d h-11 w-11 shrink-0 bg-white text-ink [--btn-shadow:rgba(27,37,80,0.12)] border-2 border-ink/10 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// ── Layout ──────────────────────────────────────────────────
export function TopBar({ title, onBack, right, className = '' }) {
  const navigate = useNavigate();
  const { t } = useApp();
  return (
    <header className={`flex shrink-0 items-center gap-3 px-5 pb-3 pt-5 ${className}`}>
      <IconButton label={t('back')} onClick={onBack ?? (() => navigate(-1))}>
        <ChevronLeft size={22} strokeWidth={3} />
      </IconButton>
      <h1 className="flex-1 truncate text-2xl font-bold text-ink">{title}</h1>
      {right}
    </header>
  );
}

export function Screen({ children, className = '' }) {
  return <div className={`paper flex h-full flex-col overflow-hidden ${className}`}>{children}</div>;
}

export function Scroll({ children, className = '' }) {
  return <div className={`no-scrollbar flex-1 overflow-y-auto px-5 pb-28 ${className}`}>{children}</div>;
}

export function BottomNav() {
  const { t } = useApp();
  const items = [
    { to: '/home', icon: Home, label: t('navHome'), color: 'text-loro' },
    { to: '/learn', icon: Sparkles, label: t('navLearn'), color: 'text-mango' },
    { to: '/words', icon: BookOpen, label: t('navWords'), color: 'text-leaf' },
    { to: '/progress', icon: LineChart, label: t('navProgress'), color: 'text-grape' },
  ];
  return (
    <nav className="absolute inset-x-3 bottom-3 z-20 flex items-stretch justify-around rounded-[1.75rem] border-2 border-ink/8 bg-white/95 px-2 py-2 shadow-[0_6px_0_0_rgba(27,37,80,0.10)] backdrop-blur">
      {items.map(({ to, icon: Icon, label, color }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 font-display text-[12px] font-semibold transition-colors ${
              isActive ? `${color} bg-cloud` : 'text-ink-soft/70 hover:text-ink'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={24} strokeWidth={isActive ? 2.8 : 2.2} />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

// ── Small pieces ────────────────────────────────────────────
export function Card({ children, className = '', ...props }) {
  return (
    <div className={`sticker ${className}`} {...props}>
      {children}
    </div>
  );
}

export function ProgressBar({ value, color = 'bg-loro', track = 'bg-ink/8', className = '', height = 'h-3.5' }) {
  const pct = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className={`${height} w-full overflow-hidden rounded-full ${track} ${className}`}>
      <div className={`h-full rounded-full ${color} transition-[width] duration-700 ease-out`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Stars({ count = 0, max = 3, size = 28, className = '' }) {
  return (
    <div className={`flex items-center gap-1 ${className}`} aria-label={`${count} of ${max} stars`}>
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          size={size}
          strokeWidth={2.2}
          className={i < count ? 'animate-pop fill-sun text-sun-dark' : 'fill-ink/8 text-ink/15'}
          style={{ animationDelay: `${i * 120}ms` }}
        />
      ))}
    </div>
  );
}

export function Pill({ children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-display text-xs font-semibold ${className}`}>
      {children}
    </span>
  );
}

export function Avatar({ avatar, size = 56, className = '' }) {
  const a = avatarFor(avatar);
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-[38%] ${a.bg} ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.58 }}
    >
      <span aria-hidden>{a.emoji}</span>
    </div>
  );
}

/**
 * A word's picture. `word` is the art key (see art/registry.js): the drawing for that
 * word and level, or `imageUrl` (real artwork) when given, else a big emoji.
 */
export function WordArt({ word, level = 0, imageUrl, emoji, size = 96, className = '', mode, ...rest }) {
  return (
    <WordPicture
      word={word}
      level={level}
      imageUrl={imageUrl}
      emoji={emoji}
      size={size}
      mode={mode ?? (size < 50 ? 'still' : 'alive')}
      className={className}
      {...rest}
    />
  );
}

const STATUS_STYLE = {
  NEW: 'bg-cloud text-ink-soft',
  LEARNING: 'bg-mango-light text-mango-dark',
  MASTERED: 'bg-leaf-light text-leaf-dark',
};

export function StatusPill({ status }) {
  const { t } = useApp();
  return (
    <Pill className={STATUS_STYLE[status] ?? STATUS_STYLE.NEW}>
      {status === 'MASTERED' && <Star size={11} className="fill-current" />}
      {t(`status${status}`)}
    </Pill>
  );
}

export function LoadingLoro({ label }) {
  const { t } = useApp();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-12">
      <Loro pose="flap-anim" size={110} />
      <p className="font-display text-lg font-medium text-ink-soft">{label ?? t('loading')}</p>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  const { t } = useApp();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <Loro pose="dizzy" size={130} />
      <p className="font-display text-xl font-semibold">{t('error')}</p>
      <p className="text-sm text-ink-soft">{error?.message}</p>
      {onRetry && (
        <Button variant="loro" onClick={onRetry} className="mt-2">
          {t('retry')}
        </Button>
      )}
    </div>
  );
}

// ── Celebration ─────────────────────────────────────────────
const CONFETTI_COLORS = ['bg-sun', 'bg-coral', 'bg-leaf', 'bg-loro', 'bg-grape', 'bg-mango'];

export function Confetti({ pieces = 36 }) {
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }).map((_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.4,
        duration: 1.4 + Math.random() * 1.1,
        rotate: Math.random() * 360,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: Math.random() > 0.5,
      })),
    [pieces],
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden" aria-hidden>
      {bits.map((b, i) => (
        <span
          key={i}
          className={`absolute -top-4 h-3 w-2.5 ${b.color} ${b.round ? 'rounded-full' : 'rounded-sm'}`}
          style={{
            left: `${b.left}%`,
            transform: `rotate(${b.rotate}deg)`,
            animation: `confetti-fall ${b.duration}s ${b.delay}s cubic-bezier(.2,.6,.4,1) forwards`,
          }}
        />
      ))}
      <style>{`@keyframes confetti-fall { to { transform: translateY(900px) rotate(720deg); opacity: .9; } }`}</style>
    </div>
  );
}

export function Modal({ open, children, onClose }) {
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div className="sticker w-full max-w-sm animate-rise p-6" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
