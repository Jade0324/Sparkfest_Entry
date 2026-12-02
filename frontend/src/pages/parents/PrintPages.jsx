import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import WordPicture from '../../art/WordPicture';
import { ArrowLeft, Printer } from 'lucide-react';
import { api } from '../../lib/api';
import { categoryName } from '../../lib/i18n';
import useAsync from '../../hooks/useAsync';
import { useApp } from '../../context/AppContext';
import { Button, ErrorState, LoadingLoro, Loro } from '../../components/ui';
import ReportView from './ReportView';

/** Full-page (outside the phone frame) printable layouts. */
function PrintShell({ children }) {
  const navigate = useNavigate();
  return (
    <div className="min-h-dvh bg-white text-ink">
      <div className="flex items-center gap-2 border-b border-ink/10 p-3 print:hidden">
        <Button variant="white" size="sm" onClick={() => navigate('/parents')}>
          <ArrowLeft size={16} /> Back
        </Button>
        <span className="flex-1" />
        <Button variant="grape" size="sm" onClick={() => window.print()}>
          <Printer size={16} /> Print / Save as PDF
        </Button>
      </div>
      <div className="mx-auto max-w-3xl p-6 print:p-0">{children}</div>
    </div>
  );
}

export function PrintReport() {
  const { childId } = useApp();
  const { data, error, loading, reload } = useAsync((signal) => api.children.report(childId, { signal }), [childId]);
  return (
    <PrintShell>
      <div className="mb-4 flex items-center gap-3">
        <Loro pose="thumbsup" size={70} />
        <div>
          <h1 className="text-3xl font-bold">LORO weekly report</h1>
          <p className="text-sm font-semibold text-ink-soft">Speech practice summary for parents and therapists</p>
        </div>
      </div>
      {loading && <LoadingLoro />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && <ReportView report={data} />}
    </PrintShell>
  );
}

/** A colouring sheet to print: the word's outline, big, with its name to trace. */
export function PrintColour() {
  const { word } = useParams();
  const { child } = useApp();
  return (
    <PrintShell>
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex items-center gap-3">
          <Loro pose="wave" size={70} />
          <h1 className="font-display text-4xl font-bold capitalize">{word}</h1>
        </div>
        <WordPicture word={word} size={520} fills={{}} />
        <p className="font-display text-5xl font-bold tracking-[0.3em] text-ink/15 capitalize">{word}</p>
        <p className="font-display text-sm font-semibold text-ink-soft">{child?.name ? `${child.name} · ` : ''}LORO colouring page</p>
      </div>
    </PrintShell>
  );
}

const TIER_EMOJI = { Fledgling: '🐣', Flyer: '🕊️', 'Sky Captain': '🦅' };

export function Certificate() {
  const [params] = useSearchParams();
  const { child, lang } = useApp();
  const kind = params.get('kind');
  const key = params.get('key');
  const reason =
    kind === 'topic'
      ? `for mastering every ${categoryName(lang, key)} word`
      : kind === 'tier'
        ? `for reaching the ${key} tier`
        : 'for practising 7 days in a row';
  const emoji = kind === 'topic' ? '🏝️' : kind === 'tier' ? TIER_EMOJI[key] ?? '🏆' : '🔥';

  return (
    <PrintShell>
      <div className="relative mx-auto w-full overflow-hidden rounded-[2rem] border-[14px] border-double border-sun bg-[radial-gradient(circle_at_top,#fff8ec,#ffffff_60%)] p-8 text-center print:rounded-none">
        <div className="absolute left-6 top-6 text-4xl">⭐</div>
        <div className="absolute right-6 top-6 text-4xl">⭐</div>
        <p className="font-display text-sm font-bold uppercase tracking-[0.3em] text-loro">Certificate of achievement</p>
        <div className="mt-2 flex items-center justify-center gap-4">
          <span className="text-6xl">{emoji}</span>
          <Loro pose="cheer" size={130} />
        </div>
        <p className="mt-1 font-display text-lg font-semibold text-ink-soft">This certificate is proudly presented to</p>
        <h1 className="mt-1 font-display text-6xl font-bold text-ink">{child?.name}</h1>
        <p className="mt-3 font-display text-2xl font-semibold">{reason}</p>
        <div className="mt-10 flex items-end justify-between px-6 font-display text-sm font-semibold text-ink-soft">
          <span>{new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</span>
          <span className="flex items-center gap-2">
            Signed, <span className="text-2xl text-loro">LORO</span> 🦜
          </span>
        </div>
      </div>
    </PrintShell>
  );
}
