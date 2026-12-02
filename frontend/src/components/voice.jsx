import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Loro, SpeechBubble } from './ui';

/**
 * LORO's subtitle. While LORO is saying `text`, each word lights up as it is spoken
 * (karaoke), so pre-readers can follow along; otherwise it is a plain bubble.
 */
export function Caption({ store, text, className = '', tail }) {
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot);
  if (!text) return null;
  const live = snap.text === text && snap.words.length > 0;
  return (
    <SpeechBubble className={className} tail={tail} key={text}>
      {live
        ? snap.words.map((w, i) => (
            <span
              key={i}
              className={`inline-block transition-[color,transform] duration-150 ${
                !snap.speaking
                  ? ''
                  : i === snap.index
                    ? '-translate-y-0.5 scale-110 text-loro'
                    : i < snap.index
                      ? 'text-ink'
                      : 'text-ink/35'
              }`}
            >
              {w.text}
              {i < snap.words.length - 1 ? ' ' : ''}
            </span>
          ))
        : text}
    </SpeechBubble>
  );
}

/** LORO who bobs and squashes in time with his own voice. */
export function TalkingLoro({ store, pose, size = 92, className = '', onClick, float = false }) {
  const ref = useRef(null);
  useEffect(() => {
    let raf;
    let smooth = 0;
    const tick = (t) => {
      const target = store.getLevel();
      smooth += (target - smooth) * 0.35;
      if (ref.current) {
        const wobble = Math.sin(t / 90) * smooth * 3;
        ref.current.style.transform = `translateY(${-smooth * 8}px) scale(${1 + smooth * 0.04}, ${1 + smooth * 0.08}) rotate(${wobble}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [store]);
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-label={onClick ? 'LORO' : undefined}
      className={`shrink-0 origin-bottom ${className}`}
    >
      <div ref={ref} className="origin-bottom will-change-transform">
        <Loro pose={pose} size={size} float={float} key={pose} />
      </div>
    </Tag>
  );
}

/** Five bouncing bars that follow the child's voice while LORO listens. */
export function MicMeter({ getLevel, className = '' }) {
  const bars = useRef([]);
  useEffect(() => {
    let raf;
    const levels = [0, 0, 0, 0, 0];
    const tick = (t) => {
      const l = getLevel();
      levels.forEach((_, i) => {
        const shaped = l * (0.6 + 0.4 * Math.abs(Math.sin(t / 120 + i * 1.3)));
        levels[i] += (shaped - levels[i]) * 0.4;
        const el = bars.current[i];
        if (el) el.style.transform = `scaleY(${0.18 + levels[i] * 0.82})`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [getLevel]);
  return (
    <div className={`flex h-10 items-end gap-1.5 ${className}`} aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          ref={(el) => (bars.current[i] = el)}
          className="h-full w-2.5 origin-bottom rounded-full bg-coral"
          style={{ transform: 'scaleY(0.18)' }}
        />
      ))}
    </div>
  );
}
