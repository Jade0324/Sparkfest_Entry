import { useEffect, useRef, useState } from 'react';
import WordPicture, { Art } from './WordPicture';
import { Backdrop } from './Backdrop';
import { TalkingLoro } from '../components/voice';
import { Loro } from '../components/ui';

/**
 * A picture-book page: background, props, LORO and the page's word.
 * Layout comes from the page's `scene` in seed/stories.json; positions are percentages
 * of the stage (x/y = top-left, w = width), the stage is 16:10.
 *
 * The word's picture is always shown, so the child can see what to say; when they say
 * it, the picture jumps for joy.
 */
export default function StoryScene({ scene, word, imageUrl, emoji, revealed = false, loroPose, store, className = '', children }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(320);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const s = scene ?? { bg: 'meadow' };
  const box = (it) => ({ left: `${it.x}%`, top: `${it.y}%`, width: `${it.w}%` });
  const loro = s.loro;
  const w = s.word;

  return (
    <div ref={ref} className={`art m-alive relative aspect-[16/10] w-full overflow-hidden rounded-[1.75rem] border-4 border-white shadow-[0_6px_0_0_rgba(27,37,80,0.10)] ${className}`}>
      <Backdrop name={s.bg} className="absolute inset-0 h-full w-full" />

      {(s.props ?? []).filter((p) => !p.front).map((p, i) => (
        <Art key={`b${i}`} k={p.k} size="auto" motion="alive" className="absolute aspect-square" style={box(p)} />
      ))}

      {w && word !== undefined && (
        <div
          className="absolute aspect-square"
          style={box(w)}
        >
          <WordPicture word={word} imageUrl={imageUrl} emoji={emoji} size="100%" cheer={revealed} />
        </div>
      )}

      {(s.cast ?? []).length > 0 && (
        <div className="absolute inset-x-[4%] bottom-[4%] flex items-end justify-center">
          {s.cast.map((k, i) => (
            <div key={k} className="aspect-square animate-pop" style={{ width: `${Math.min(20, 88 / s.cast.length)}%`, animationDelay: `${i * 120}ms` }}>
              <WordPicture word={k} size="100%" mode="alive" />
            </div>
          ))}
        </div>
      )}

      {(s.props ?? []).filter((p) => p.front).map((p, i) => (
        <Art key={`f${i}`} k={p.k} size="auto" motion="alive" className="absolute aspect-square" style={box(p)} />
      ))}

      {loro && (
        <div className="absolute" style={box(loro)}>
          {store ? (
            <TalkingLoro store={store} pose={loroPose ?? loro.pose} size={(width * loro.w) / 100} />
          ) : (
            <Loro pose={loroPose ?? loro.pose} size={(width * loro.w) / 100} />
          )}
        </div>
      )}
      {children}
    </div>
  );
}
