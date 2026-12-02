import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, BarChart3, Mic2, Play, Printer, ShieldCheck, SlidersHorizontal, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { categoryName } from '../../lib/i18n';
import useAsync from '../../hooks/useAsync';
import { useApp } from '../../context/AppContext';
import { Button, Card, ErrorState, LoadingLoro, Loro, Screen, TopBar } from '../../components/ui';
import ReportView from './ReportView';

const GATE_KEY = 'loro.parentOk';
const TABS = [
  { key: 'report', label: 'Report', icon: BarChart3 },
  { key: 'diary', label: 'Voice diary', icon: Mic2 },
  { key: 'controls', label: 'Controls', icon: SlidersHorizontal },
  { key: 'certificates', label: 'Awards', icon: Award },
];

/** Grown-ups only: weekly report, voice diary, daily goal/limits, consent and certificates (English). */
export default function ParentCorner() {
  const navigate = useNavigate();
  const [ok, setOk] = useState(() => sessionStorage.getItem(GATE_KEY) === '1');
  const [tab, setTab] = useState('report');

  if (!ok) {
    return (
      <Gate
        onPass={() => {
          sessionStorage.setItem(GATE_KEY, '1');
          setOk(true);
        }}
        onBack={() => navigate(-1)}
      />
    );
  }

  return (
    <Screen>
      <TopBar title="Grown-ups corner" onBack={() => navigate('/home')} />
      <div className="mx-5 mb-3 grid shrink-0 grid-cols-4 gap-1 rounded-2xl bg-white p-1.5">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 font-display text-[11px] font-semibold ${
              tab === key ? 'bg-grape text-white' : 'text-ink-soft'
            }`}
          >
            <Icon size={18} /> {label}
          </button>
        ))}
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-10">
        {tab === 'report' && <ReportTab />}
        {tab === 'diary' && <DiaryTab onEnable={() => setTab('controls')} />}
        {tab === 'controls' && <ControlsTab />}
        {tab === 'certificates' && <CertificatesTab />}
      </div>
    </Screen>
  );
}

/** A simple "are you a grown-up?" check (multiplication), not security. */
function Gate({ onPass, onBack }) {
  const { a, b } = useMemo(() => ({ a: 3 + Math.floor(Math.random() * 7), b: 3 + Math.floor(Math.random() * 7) }), []);
  const [value, setValue] = useState('');
  const [wrong, setWrong] = useState(false);
  const press = (d) => {
    setWrong(false);
    const next = (value + d).slice(0, 3);
    setValue(next);
    if (Number(next) === a * b) onPass();
    else if (next.length >= String(a * b).length) {
      setWrong(true);
      setTimeout(() => setValue(''), 500);
    }
  };
  return (
    <Screen>
      <TopBar title="Grown-ups only" onBack={onBack} />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8">
        <Loro pose="curious" size={110} />
        <p className="text-center font-display text-lg font-semibold text-ink-soft">To continue, answer:</p>
        <p className="font-display text-4xl font-bold">
          {a} × {b} = <span className={`inline-block min-w-16 border-b-4 ${wrong ? 'animate-shake border-coral text-coral' : 'border-grape'}`}>{value || ' '}</span>
        </p>
        <div className="grid w-full max-w-64 grid-cols-3 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((d, i) =>
            d === '' ? (
              <span key={i} />
            ) : (
              <button
                key={i}
                type="button"
                onClick={() => (d === '⌫' ? setValue((v) => v.slice(0, -1)) : press(String(d)))}
                className="btn-3d h-14 border-2 border-ink/10 bg-white text-2xl text-ink [--btn-shadow:rgba(27,37,80,0.12)]"
              >
                {d}
              </button>
            ),
          )}
        </div>
      </div>
    </Screen>
  );
}

function ReportTab() {
  const navigate = useNavigate();
  const { childId } = useApp();
  const { data, error, loading, reload } = useAsync((signal) => api.children.report(childId, { signal }), [childId]);
  if (loading) return <LoadingLoro />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <>
      <ReportView report={data} />
      <Button variant="white" className="mt-4 w-full" onClick={() => navigate('/print/report')}>
        <Printer size={18} /> Print or save as PDF
      </Button>
    </>
  );
}

function DiaryTab({ onEnable }) {
  const { childId, child } = useApp();
  const { data, error, loading, reload } = useAsync((signal) => api.children.voiceDiary(childId, { signal }), [childId]);
  const [confirm, setConfirm] = useState(false);

  const removeAll = async () => {
    await api.children.deleteVoiceDiary(childId);
    setConfirm(false);
    reload();
  };

  return (
    <div className="space-y-3">
      <Card className="p-4">
        <p className="font-display font-bold">Hear the progress</p>
        <p className="mt-1 text-sm text-ink-soft">
          LORO keeps your child&apos;s <b>first</b> try and <b>best</b> try for each word and level, so you can hear how their speech
          is growing. Recordings stay on this computer.
        </p>
        {!child.voiceDiary && (
          <Button variant="grape" size="sm" className="mt-3" onClick={onEnable}>
            Turn on the voice diary
          </Button>
        )}
      </Card>
      {loading && <LoadingLoro />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data?.length === 0 && <p className="py-6 text-center text-sm font-semibold text-ink-soft">No recordings yet.</p>}
      {data?.map((e) => (
        <Card key={`${e.exerciseId}-${e.level}-${e.language}`} className="p-3">
          <div className="mb-2 flex items-center gap-2">
            <span className="text-2xl">{e.emoji}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display font-bold">{e.targetText}</p>
              <p className="text-xs font-semibold text-ink-soft">
                {e.word} · level {e.level} · {e.language === 'TL' ? 'Tagalog' : 'English'}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ClipButton label="First try" clip={e.first} childId={childId} cls="text-mango-dark" />
            <ClipButton label="Best try" clip={e.best} childId={childId} cls="text-leaf-dark" />
          </div>
        </Card>
      ))}
      {data?.length > 0 &&
        (confirm ? (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="white" onClick={() => setConfirm(false)}>
              Keep them
            </Button>
            <Button variant="coral" onClick={removeAll}>
              Delete all
            </Button>
          </div>
        ) : (
          <Button variant="ghost" className="w-full text-coral-dark" onClick={() => setConfirm(true)}>
            <Trash2 size={16} /> Delete all recordings
          </Button>
        ))}
    </div>
  );
}

function ClipButton({ label, clip, childId, cls }) {
  if (!clip) {
    return <div className="rounded-2xl bg-ink/5 px-3 py-2 text-center text-xs font-semibold text-ink/40">{label}: —</div>;
  }
  const play = () => new Audio(api.children.clipUrl(childId, clip.id)).play().catch(() => {});
  return (
    <button type="button" onClick={play} className={`btn-3d gap-1.5 border-2 border-ink/10 bg-white px-2 py-2 text-xs ${cls} [--btn-shadow:rgba(27,37,80,0.1)]`}>
      <Play size={14} className="fill-current" /> {label} · {Math.round(clip.score)}%
      <span className="text-ink-soft">{new Date(clip.recordedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
    </button>
  );
}

function Toggle({ on, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? 'bg-leaf' : 'bg-ink/15'}`}
    >
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-7' : 'left-1'}`} />
    </button>
  );
}

function ControlsTab() {
  const { childId, child, setChild } = useApp();
  const [error, setError] = useState(null);
  const save = async (patch) => {
    setError(null);
    try {
      setChild(await api.children.settings(childId, patch));
    } catch (e) {
      setError(e);
    }
  };

  return (
    <div className="space-y-3">
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck size={26} className="mt-0.5 shrink-0 text-grape" />
          <div className="flex-1">
            <p className="font-display font-bold">AI listening</p>
            <p className="mt-1 text-sm text-ink-soft">
              To score pronunciation and give tips, LORO sends a short recording of each try to Google&apos;s Gemini AI. LORO
              doesn&apos;t keep these recordings (unless you turn on the voice diary below). Without AI listening, LORO uses the
              browser&apos;s speech recognition only.
            </p>
            {child.aiConsent == null && <p className="mt-2 text-sm font-bold text-grape-dark">Please choose:</p>}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant={child.aiConsent === true ? 'leaf' : 'white'} size="sm" onClick={() => save({ aiConsent: true })}>
                Allow
              </Button>
              <Button variant={child.aiConsent === false ? 'coral' : 'white'} size="sm" onClick={() => save({ aiConsent: false })}>
                Don&apos;t allow
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <p className="font-display font-bold">Daily goal</p>
        <p className="text-sm text-ink-soft">Words to practise each day (the ring on the Home screen).</p>
        <div className="mt-3 flex items-center justify-center gap-4">
          <Button variant="white" size="sm" onClick={() => save({ dailyGoalWords: Math.max(1, child.dailyGoalWords - 1) })}>
            −
          </Button>
          <span className="w-20 text-center font-display text-3xl font-bold">{child.dailyGoalWords}</span>
          <Button variant="white" size="sm" onClick={() => save({ dailyGoalWords: Math.min(30, child.dailyGoalWords + 1) })}>
            +
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <p className="font-display font-bold">Daily time limit</p>
        <p className="text-sm text-ink-soft">After this, LORO gets sleepy and suggests a rest (your child can finish one more word).</p>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {[0, 10, 15, 20, 30].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => save({ dailyLimitMinutes: m })}
              className={`rounded-xl py-2 font-display text-sm font-bold ${child.dailyLimitMinutes === m ? 'bg-grape text-white' : 'bg-cloud text-ink-soft'}`}
            >
              {m === 0 ? 'Off' : `${m}m`}
            </button>
          ))}
        </div>
      </Card>

      <Card className="flex items-center gap-3 p-4">
        <Mic2 size={24} className="shrink-0 text-loro" />
        <div className="flex-1">
          <p className="font-display font-bold">Voice diary</p>
          <p className="text-sm text-ink-soft">Keep the first and best recording of each word on this computer.</p>
        </div>
        <Toggle on={child.voiceDiary} onChange={(v) => save({ voiceDiary: v })} label="Voice diary" />
      </Card>
      {error && <p className="text-center text-sm font-semibold text-coral">{error.message}</p>}
    </div>
  );
}

function CertificatesTab() {
  const navigate = useNavigate();
  const { childId, lang } = useApp();
  const { data, error, loading, reload } = useAsync(
    async (signal) => {
      const [dashboard, dictionary] = await Promise.all([
        api.children.dashboard(childId, { signal }),
        api.children.dictionary(childId, lang, { signal }),
      ]);
      return { dashboard, dictionary };
    },
    [childId, lang],
  );
  if (loading) return <LoadingLoro />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const byCat = data.dictionary.entries.reduce((m, e) => ((m[e.category] ??= []).push(e), m), {});
  const awards = [
    ...Object.entries(byCat).map(([cat, list]) => {
      const mastered = list.filter((e) => e.status === 'MASTERED').length;
      return {
        kind: 'topic', key: cat, emoji: '🏝️', title: `${categoryName(lang, cat)} champion`,
        earned: mastered === list.length, need: `${mastered}/${list.length} words mastered`,
      };
    }),
    ...['Fledgling', 'Flyer', 'Sky Captain'].map((tier, i) => ({
      kind: 'tier', key: tier, emoji: ['🐣', '🕊️', '🦅'][i], title: `${tier} tier`,
      earned: data.dashboard.tier.level >= i + 2, need: `Reach the ${tier} tier`,
    })),
    {
      kind: 'streak', key: '7', emoji: '🔥', title: '7-day streak',
      earned: data.dashboard.bestStreak >= 7, need: `Best streak: ${data.dashboard.bestStreak} days`,
    },
  ];

  return (
    <div className="space-y-2.5">
      <p className="text-sm text-ink-soft">Print a certificate to celebrate milestones with your child.</p>
      {awards.map((a) => (
        <Card key={`${a.kind}-${a.key}`} className={`flex items-center gap-3 p-3 ${a.earned ? '' : 'opacity-55'}`}>
          <span className={`text-3xl ${a.earned ? '' : 'grayscale'}`}>{a.emoji}</span>
          <div className="flex-1">
            <p className="font-display font-bold">{a.title}</p>
            <p className="text-xs font-semibold text-ink-soft">{a.earned ? 'Earned!' : a.need}</p>
          </div>
          {a.earned && (
            <Button variant="sun" size="sm" onClick={() => navigate(`/print/certificate?kind=${a.kind}&key=${encodeURIComponent(a.key)}`)}>
              <Printer size={15} /> Print
            </Button>
          )}
        </Card>
      ))}
    </div>
  );
}
