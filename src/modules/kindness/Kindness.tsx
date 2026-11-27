import { useMemo, useState } from 'react';
import { PageShell } from '@/components/layout/PageShell';
import { Button, LinkButton } from '@/components/ui/Button';
import { TextArea, TextField } from '@/components/ui/Fields';
import { Modal } from '@/components/ui/Modal';
import { Reveal } from '@/components/ui/Reveal';
import { SceneCanvas, SceneFallback } from '@/three/SceneCanvas';
import { KindnessScene } from '@/three/scenes/KindnessScene';
import { useAmbient } from '@/three/useAmbient';
import { BADGES, CATEGORY_INFO, ENCOURAGEMENTS, KINDNESS_ACTIVITIES, dailySuggestion, type KindnessActivity, type KindnessCategory } from '@/content/kindness';
import { validateName, validateText } from '@/lib/validation';
import { newId, todayISO } from '@/lib/id';
import { useApp } from '@/store/useApp';

const NEXT_GOALS: { id: string; need: (n: number) => number; label: string }[] = [
  { id: 'first-spark', need: () => 1, label: 'First Spark' },
  { id: 'lantern-lighter', need: () => 5, label: 'Lantern Lighter' },
  { id: 'kindness-keeper', need: () => 12, label: 'Kindness Keeper' },
];

export default function Kindness() {
  const progress = useApp((s) => s.progress);
  const updateProgress = useApp((s) => s.updateProgress);
  const save = useApp((s) => s.save);
  const toast = useApp((s) => s.toast);
  const [cat, setCat] = useState<KindnessCategory | 'all'>('all');
  const [open, setOpen] = useState<KindnessActivity | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [to, setTo] = useState('');
  const [msg, setMsg] = useState('');
  const [keep, setKeep] = useState(true);
  const [errs, setErrs] = useState<{ to?: string; msg?: string }>({});
  useAmbient('wonder');

  const today = todayISO();
  const daily = dailySuggestion(today);
  const todays = progress.kindness.filter((k) => k.date === today).length;
  const total = progress.kindness.length;
  const filtered = useMemo(() => KINDNESS_ACTIVITIES.filter((a) => cat === 'all' || a.category === cat), [cat]);
  const doneCount = (id: string) => progress.kindness.filter((k) => k.activityId === id).length;
  const nextGoal = NEXT_GOALS.find((g) => total < g.need(total));

  const close = () => { setOpen(null); setPicked(null); setTo(''); setMsg(''); setErrs({}); };
  const complete = async (a: KindnessActivity) => {
    await updateProgress((p) => ({ ...p, kindness: [...p.kindness, { activityId: a.id, date: todayISO() }] }));
    toast('success', `${a.feedback} ${ENCOURAGEMENTS[(total + 1) % ENCOURAGEMENTS.length]}`);
    close();
  };
  const submitNote = async (a: KindnessActivity) => {
    const n = validateName(to, 'person', 24);
    const m = validateText(msg, 'thank-you note', 200);
    if (!n.ok || !m.ok) return setErrs({ to: n.ok ? undefined : n.message, msg: m.ok ? undefined : m.message });
    if (keep) {
      const now = Date.now();
      await save('memories', { id: newId('mem'), title: `Thank you, ${n.value}`, message: m.value, kind: 'message', mood: '💌', color: '#ffb3d1', plant: 'rosebud', growth: 1, wateredOn: [], createdAt: now, updatedAt: now });
    }
    await complete(a);
  };

  return (
    <PageShell moduleId="kindness" subtitle="Gentle activities for sharing, caring and friendship. There is no score and no timer. Every kind thing lights a lantern.">
      <section aria-label="Kindness lanterns" className="mb-6">
        <SceneCanvas
          className="h-64 overflow-hidden rounded-[28px] md:h-80"
          label={`A carnival with a string of lanterns. ${Math.min(total, 12)} of 12 lanterns are glowing.`}
          pageScroll
          testId="kindness-scene"
          fallback={<SceneFallback emojis={['🏮', '🎪', '💛', '🎈']} from="#6b3bbd" to="#ff9bd8" text={`${Math.min(total, 12)} of 12 lanterns are glowing`} />}
        >
          <KindnessScene lit={Math.min(total, 12)} />
        </SceneCanvas>
        <div className="glass mt-3 flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-lg font-bold" data-testid="lantern-count">🏮 {total} kind lantern{total === 1 ? '' : 's'} lit · {todays} today</p>
          <p className="text-base text-lavender">{nextGoal ? `Next badge: ${nextGoal.label} at ${nextGoal.need(total)} lanterns` : 'You have lit a whole string of lanterns. Keep shining!'}</p>
        </div>
      </section>

      <Reveal>
        <section className="panel mb-6 flex flex-wrap items-center gap-4 p-5" aria-labelledby="daily">
          <span className="text-6xl" aria-hidden="true">{daily.emoji}</span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold uppercase tracking-widest text-violet">Today’s kindness idea</p>
            <h2 id="daily" className="text-2xl font-extrabold text-ink">{daily.title}</h2>
            <p>{daily.description}</p>
          </div>
          <Button onClick={() => setOpen(daily)} data-testid="daily-do">💛 Try it</Button>
        </section>
      </Reveal>

      <div role="group" aria-label="Activity types" className="mb-4 flex flex-wrap gap-2">
        <button className={`btn btn-sm ${cat === 'all' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setCat('all')} aria-pressed={cat === 'all'}>All</button>
        {(Object.keys(CATEGORY_INFO) as KindnessCategory[]).map((c) => (
          <button key={c} className={`btn btn-sm ${cat === c ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setCat(c)} aria-pressed={cat === c} data-testid={`cat-${c}`}>
            <span aria-hidden="true">{CATEGORY_INFO[c].emoji}</span> {CATEGORY_INFO[c].label}
          </button>
        ))}
      </div>
      {cat !== 'all' && <p className="mb-3 text-lg">{CATEGORY_INFO[cat].blurb}</p>}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="activity-list">
        {filtered.map((a, i) => (
          <li key={a.id}>
            <Reveal delay={Math.min(i, 6) * 0.03}>
              <button onClick={() => setOpen(a)} className="panel flex h-full w-full flex-col gap-2 p-4 text-left transition-transform hover:-translate-y-1" data-testid={`kact-${a.id}`}>
                <span className="text-4xl" aria-hidden="true">{a.emoji}</span>
                <span className="font-display text-xl font-extrabold text-ink">{a.title}</span>
                <span className="text-sm font-bold text-violet">{CATEGORY_INFO[a.category].label}</span>
                <span className="text-sm">{a.description}</span>
                {doneCount(a.id) > 0 && <span className="mt-auto text-sm font-bold text-[#0f5a38]">💛 Done {doneCount(a.id)} time{doneCount(a.id) === 1 ? '' : 's'}. Do it again any time!</span>}
              </button>
            </Reveal>
          </li>
        ))}
      </ul>

      <section className="glass mt-8 p-5" aria-labelledby="badges">
        <h2 id="badges" className="text-2xl font-extrabold">🏅 Lantern badges</h2>
        <p className="text-lavender">Badges are just for celebrating. Nobody can lose them, and there is no ranking.</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BADGES.map((b) => {
            const has = progress.badges.includes(b.id);
            return (
              <li key={b.id} className={`flex items-center gap-3 rounded-2xl p-3 ${has ? 'bg-gold text-ink' : 'bg-white/10'}`} data-testid={`badge-${b.id}`} data-earned={has}>
                <span className={`text-4xl ${has ? '' : 'opacity-40 grayscale'}`} aria-hidden="true">{b.emoji}</span>
                <span><span className="block font-display font-bold">{b.name}</span><span className="text-sm">{b.description}</span><span className="sr-only">{has ? ' Earned.' : ' Not earned yet.'}</span></span>
              </li>
            );
          })}
        </ul>
      </section>

      <Modal open={!!open} title={open ? `${open.emoji} ${open.title}` : ''} onClose={close} wide>
        {open && (
          <div className="space-y-4">
            <p className="text-lg">{open.description}</p>
            {open.type === 'do' && (
              <div className="space-y-3">
                <p className="rounded-2xl bg-[#eee8ff] p-3 text-sm">Do this one in real life, with a grown-up nearby if you need. When you have done it, light your lantern!</p>
                <Button onClick={() => complete(open)} data-testid="light-lantern">🏮 I did it! Light a lantern</Button>
              </div>
            )}
            {open.type === 'choose' && open.options && (
              <div className="space-y-3">
                <div className="grid gap-2" role="group" aria-label="Choices">
                  {open.options.map((o, i) => (
                    <button key={i} onClick={() => setPicked(i)} aria-pressed={picked === i} disabled={picked !== null && picked !== i} className={`rounded-2xl border-2 p-3 text-left text-lg font-semibold ${picked === i ? 'border-mint bg-[#e6fff4]' : 'border-[#cdbff7] bg-white hover:border-violet'}`} data-testid={`choice-${i}`}>
                      {o.text}
                    </button>
                  ))}
                </div>
                {picked !== null && (
                  <div className="rounded-2xl bg-[#e6fff4] p-4" role="status" data-testid="choice-response">
                    <p className="text-lg font-bold">{open.options[picked].response}</p>
                    <Button className="mt-3" onClick={() => complete(open)} data-testid="light-lantern">🏮 Light a lantern</Button>
                  </div>
                )}
              </div>
            )}
            {open.type === 'appreciate' && (
              <div className="space-y-3">
                <TextField label="Who is it for?" value={to} onChange={(v) => { setTo(v); setErrs((e) => ({ ...e, to: undefined })); }} maxLength={24} error={errs.to} placeholder="Mum, Grandpa, my teacher, a friend…" />
                <TextArea label="Your thank-you note" value={msg} onChange={(v) => { setMsg(v); setErrs((e) => ({ ...e, msg: undefined })); }} maxLength={200} rows={4} error={errs.msg} placeholder="Thank you for…" />
                <label className="flex items-center gap-2 font-semibold"><input type="checkbox" className="h-5 w-5 accent-[#7c4dff]" checked={keep} onChange={(e) => setKeep(e.target.checked)} /> Keep a copy in my Memory Garden (private)</label>
                <Button onClick={() => submitNote(open)} data-testid="send-note">💌 Finish my note & light a lantern</Button>
              </div>
            )}
          </div>
        )}
      </Modal>
      <div className="mt-6 flex flex-wrap gap-3"><LinkButton to="/memory" variant="secondary">🌻 Memory Garden</LinkButton><LinkButton to="/dreamland?tab=islands" variant="secondary">🏝️ Visit Dreamland</LinkButton></div>
    </PageShell>
  );
}
