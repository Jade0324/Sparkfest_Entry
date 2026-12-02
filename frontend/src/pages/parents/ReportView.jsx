import { ArrowDown, ArrowUp, Clock, Flame, Sparkles, Target } from 'lucide-react';
import { DEFAULT_TIP, HOME_IDEAS, SOUND_STATUS, SOUND_TIPS } from '../../lib/parentTips';

const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

/** The weekly report (shared by the parent corner and the printable page). */
export default function ReportView({ report }) {
  const r = report;
  const trend = r.avgScore != null && r.prevAvgScore != null ? r.avgScore - r.prevAvgScore : null;
  const maxMin = Math.max(5, ...r.days.map((d) => d.minutes));

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-ink-soft">
        {fmtDate(r.from)} – {fmtDate(r.to)} · {r.child.name} · {r.tier} · ⭐ {r.totalStars}
      </p>

      <div className="grid grid-cols-2 gap-3">
        <Tile icon={Clock} label="Minutes practised" value={r.minutes} tone="text-loro" />
        <Tile icon={Flame} label="Days practised" value={`${r.daysPracticed}/7`} sub={`${r.currentStreak}-day streak`} tone="text-mango" />
        <Tile icon={Target} label="Words practised" value={r.wordsPracticed} sub={`${r.attempts} tries`} tone="text-grape" />
        <Tile
          icon={Sparkles}
          label="Average score"
          value={r.avgScore != null ? `${r.avgScore}%` : '—'}
          sub={
            trend == null ? 'first week' : (
              <span className={`inline-flex items-center gap-0.5 ${trend >= 0 ? 'text-leaf-dark' : 'text-coral-dark'}`}>
                {trend >= 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />} {Math.abs(trend)} vs last week
              </span>
            )
          }
          tone="text-leaf"
        />
      </div>

      <section className="sticker p-4">
        <h3 className="mb-3 font-bold">Practice time</h3>
        <div className="flex h-28 items-end justify-between gap-2">
          {r.days.map((d) => (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] font-bold text-ink-soft">{d.minutes || ''}</span>
              <div className="w-full rounded-t-lg bg-loro/85" style={{ height: `${(d.minutes / maxMin) * 80}px`, minHeight: d.minutes ? 6 : 2 }} />
              <span className="text-xs font-semibold text-ink-soft">{d.label.slice(0, 2)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="sticker p-4">
        <h3 className="font-bold">Words</h3>
        <p className="mb-2 text-sm font-semibold text-ink-soft">
          {r.wordsMastered} of {r.totalWords} words mastered (all three levels passed).
        </p>
        {r.newlyMastered.length > 0 && (
          <p className="mb-2 text-sm">
            <span className="font-bold text-leaf-dark">New this week: </span>
            {r.newlyMastered.join(', ')}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <WordList title="Strongest" items={r.strongest} cls="text-leaf-dark" />
          <WordList title="Needs practice" items={r.needsWork} cls="text-coral-dark" />
        </div>
      </section>

      <section className="sticker p-4">
        <h3 className="mb-1 font-bold">Sounds</h3>
        <p className="mb-3 text-xs font-semibold text-ink-soft">Each word focuses on one sound. Scores are the latest try per word.</p>
        <div className="space-y-2.5">
          {r.sounds.map((s) => {
            const st = SOUND_STATUS[s.status] ?? SOUND_STATUS.NEW;
            return (
              <div key={s.phoneme} className="rounded-2xl bg-cloud/60 p-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-white px-2 py-0.5 font-mono text-sm font-bold">{s.phoneme}</span>
                  <span className="flex-1 truncate text-sm font-semibold">{s.words.join(', ')}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${st.cls}`}>
                    {st.label}
                    {s.avgScore != null ? ` · ${s.avgScore}%` : ''}
                  </span>
                </div>
                {(s.status === 'PRACTICE' || s.status === 'WORKING') && (
                  <p className="mt-1.5 text-xs leading-snug text-ink-soft">💡 {SOUND_TIPS[s.phoneme] ?? DEFAULT_TIP}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="sticker p-4">
        <h3 className="mb-2 font-bold">Ideas for home</h3>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-snug">
          {HOME_IDEAS.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Tile({ icon: Icon, label, value, sub, tone }) {
  return (
    <div className="sticker p-3">
      <Icon size={18} className={tone} />
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
      <p className="text-xs font-semibold text-ink-soft">{label}</p>
      {sub && <p className="text-[11px] font-semibold text-ink-soft/80">{sub}</p>}
    </div>
  );
}

function WordList({ title, items, cls }) {
  return (
    <div>
      <p className={`mb-1 font-bold ${cls}`}>{title}</p>
      {items.length === 0 ? (
        <p className="text-ink-soft">—</p>
      ) : (
        items.map((w) => (
          <p key={w.exerciseId}>
            {w.emoji} {w.word} <span className="text-ink-soft">· {Math.round(w.latestScore)}%</span>
          </p>
        ))
      )}
    </div>
  );
}
