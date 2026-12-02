import { useSearchParams } from 'react-router-dom';
import WordPicture, { Art } from '../art/WordPicture';
import { WORD_LEVELS } from '../art/registry';
import { BACKGROUNDS, PROPS } from '../art/catalog';
import { Backdrop } from '../art/Backdrop';
import { LORO_POSES } from '../components/loroPoses';
import StoryScene from '../art/StoryScene';
import { artKey } from '../art/registry';
import { api } from '../lib/api';
import useAsync from '../hooks/useAsync';

const STORY_IDS = ['animal-friends', 'fruit-basket', 'busy-day'];

/** Every page of every story, before and after the word is said (uses the first child profile). */
function StoryPages({ lang, revealed }) {
  const { data } = useAsync((signal) => Promise.all(STORY_IDS.map((id) => api.children.story(1, id, lang, { signal }))), [lang]);
  return (data ?? []).map((story) => (
    <div key={story.id} className="mb-6">
      <p className="mb-2 font-display font-bold">{story.title}</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
        {story.pages.map((pg, i) => (
          <div key={i}>
            <StoryScene
              scene={pg.scene}
              word={pg.word ? artKey(pg.targetWord) : undefined}
              imageUrl={pg.imageUrl}
              emoji={pg.emoji}
              revealed={revealed}
            />
            <p className="mt-1 text-xs font-semibold text-ink-soft">
              {pg.before} <b>{pg.word}</b> {pg.after}
            </p>
          </div>
        ))}
      </div>
    </div>
  ));
}

/**
 * Every drawing in the art kit on one page: the checklist for replacing blueprint art
 * with real artwork (see docs/ASSETS.md). Open /art; add ?still to freeze motion.
 */
export default function ArtGallery() {
  const [params] = useSearchParams();
  const mode = params.has('still') ? 'still' : 'alive';
  const only = params.get('only');
  const section = (name) => !only || only === name;
  return (
    <div className="min-h-dvh bg-cream p-6 text-ink">
      <h1 className="text-3xl font-bold">LORO art kit</h1>
      <p className="mb-6 text-sm font-semibold text-ink-soft">
        Blueprint drawings. Each word has three pictures: the thing · doing something · the full sentence.
      </p>

      {section('words') && (
        <section className="mb-10">
          <h2 className="mb-3 text-xl font-bold">Words</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(420px,1fr))] gap-4">
            {Object.keys(WORD_LEVELS).map((k) => (
              <div key={k} className="sticker p-3">
                <p className="mb-1 font-display font-bold capitalize">{k}</p>
                <div className="flex items-end gap-2">
                  {[0, 1, 2].map((l) => (
                    <WordPicture key={l} word={k} level={l} size={120} mode={mode} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {section('props') && (
        <section className="mb-10">
          <h2 className="mb-3 text-xl font-bold">Props</h2>
          <div className="flex flex-wrap gap-3">
            {Object.keys(PROPS).map((k) => (
              <div key={k} className="sticker flex flex-col items-center p-2">
                <Art k={k} size={90} motion={mode} />
                <span className="text-xs font-bold">{k}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {section('backgrounds') && (
        <section className="mb-10">
          <h2 className="mb-3 text-xl font-bold">Backgrounds</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
            {Object.keys(BACKGROUNDS).map((k) => (
              <div key={k} className={`art m-${mode} sticker overflow-hidden`}>
                <Backdrop name={k} className="block aspect-[16/10] w-full" />
                <p className="p-2 text-xs font-bold">{k}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {section('colour') && (
        <section className="mb-10">
          <h2 className="mb-3 text-xl font-bold">Colouring outlines</h2>
          <div className="flex flex-wrap gap-2">
            {Object.keys(WORD_LEVELS).map((k) => (
              <WordPicture key={k} word={k} size={100} fills={{}} />
            ))}
          </div>
        </section>
      )}

      {section('stories') && (
        <section className="mb-10">
          <h2 className="mb-3 text-xl font-bold">Story pages {params.has('revealed') ? '(word said)' : '(waiting for the word)'}</h2>
          <StoryPages lang={params.get('lang') ?? 'EN'} revealed={params.has('revealed')} />
        </section>
      )}

      {section('loro') && LORO_POSES && (
        <section>
          <h2 className="mb-3 text-xl font-bold">LORO poses (original art)</h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(LORO_POSES).map(([k, src]) => (
              <div key={k} className="sticker flex flex-col items-center p-2">
                <img src={src} alt="" className="h-20 w-20 object-contain" />
                <span className="text-xs font-bold">{k}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
