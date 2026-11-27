import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { TextArea, TextField } from '@/components/ui/Fields';
import { CostumeEditor, PumpkinEditor } from '@/modules/studio/editors';
import { validateName, validateText } from '@/lib/validation';
import { newId } from '@/lib/id';
import { useApp } from '@/store/useApp';
import { SourceChips } from './FactBadge';
import type { ActivityDef, VerifiedSource } from '@/types';

interface ActProps {
  activity: ActivityDef;
  destinationId: string;
  sources: VerifiedSource[];
  onDone: () => void;
}

/* ---------------------------------------------------------------- Quiz */
interface QuizOption { text: string; correct?: boolean; response: string }
interface QuizQuestion { q: string; options: QuizOption[]; learn?: string; sourceIds?: string[] }

export function QuizActivity({ activity, sources, onDone }: ActProps) {
  const questions = (activity.config.questions as QuizQuestion[]) ?? [];
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = questions[qi];
  if (!q) return null;
  const last = qi === questions.length - 1;
  const opt = picked !== null ? q.options[picked] : null;
  return (
    <div className="space-y-4" data-testid="quiz">
      <p className="font-display text-sm font-bold uppercase tracking-widest text-violet">Question {qi + 1} of {questions.length}</p>
      <h4 className="text-2xl font-extrabold text-ink">{q.q}</h4>
      <div className="grid gap-2" role="group" aria-label="Answers">
        {q.options.map((o, i) => (
          <button key={i} disabled={picked !== null} aria-pressed={picked === i} onClick={() => setPicked(i)} className={`rounded-2xl border-2 p-3 text-left text-lg font-semibold transition-colors ${picked === i ? (o.correct ? 'border-mint bg-[#e6fff4]' : 'border-gold bg-[#fff8dc]') : 'border-[#cdbff7] bg-white hover:border-violet'} text-ink`}>
            {o.text}
          </button>
        ))}
      </div>
      {opt && (
        <div className="rounded-2xl bg-[#eee8ff] p-4 text-ink" role="status" data-testid="quiz-feedback">
          <p className="text-lg font-bold">{opt.correct ? '🌟 Yes!' : '💡 Good thinking!'} {opt.response}</p>
          {q.learn && <p className="mt-1">{q.learn}<SourceChips ids={q.sourceIds} sources={sources} /></p>}
          <Button className="mt-3" onClick={() => { if (last) onDone(); else { setQi(qi + 1); setPicked(null); } }} data-testid="quiz-next">{last ? '🎉 Finish quiz' : 'Next question →'}</Button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------- Lantern */
export function LanternActivity({ activity, onDone }: ActProps) {
  const base = String(activity.config.base ?? 'pumpkin');
  const note = activity.config.note as string | undefined;
  const preset = base === 'turnip' ? { color: '#e9f4c0', face: 'happy-eyes', shape: 'lumpy', decor: [] as string[] } : undefined;
  return (
    <div className="space-y-3">
      {note && <p className="rounded-2xl bg-[#eee8ff] p-3 text-ink">{note}</p>}
      <PumpkinEditor preset={preset} inspiration={String(activity.config.inspiredBy ?? '')} saveLabel="🕯️ Light it & save" onSaved={onDone} stageClass="h-72" />
    </div>
  );
}

/* ------------------------------------------------------------- Costume */
export function CostumeActivity({ activity, onDone }: ActProps) {
  return <CostumeEditor inspiration={String(activity.config.setId ?? '')} saveLabel="🎉 Add to my costume gallery" onSaved={onDone} stageClass="h-80" />;
}

/* ------------------------------------------- Decorate & Remember (shared) */
interface Item { id: string; emoji: string; label: string }
interface Placed { key: string; id: string; emoji: string; label: string; x: number; y: number; s: number }

export function DecorateActivity({ activity, destinationId, onDone }: ActProps) {
  const items = (activity.config.items as Item[]) ?? [];
  const background = String(activity.config.background ?? 'linear-gradient(#3a2f7a,#6c5fa8)');
  const remember = activity.type === 'remember';
  const save = useApp((s) => s.save);
  const toast = useApp((s) => s.toast);
  const area = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<string | null>(items[0]?.id ?? null);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [who, setWho] = useState('');
  const [msg, setMsg] = useState('');
  const [errs, setErrs] = useState<{ who?: string; msg?: string }>({});
  const counter = useRef(0);
  const place = (x: number, y: number) => {
    const it = items.find((i) => i.id === sel);
    if (!it || placed.length >= 40) return;
    setPlaced((p) => [...p, { key: `p${counter.current++}`, id: it.id, emoji: it.emoji, label: it.label, x, y, s: 0.8 + Math.random() * 0.6 }]);
  };
  const onArea = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-placed]')) return;
    const r = area.current!.getBoundingClientRect();
    place(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  };
  const autoPlace = () => place(10 + Math.random() * 80, 30 + Math.random() * 60);
  const prompt = String(activity.config.prompt ?? '');

  const finish = async () => {
    if (!remember) return onDone();
    const w = validateName(who, 'person', 24);
    const m = validateText(msg, 'memory', 240);
    if (!w.ok || !m.ok) return setErrs({ who: w.ok ? undefined : w.message, msg: m.ok ? undefined : m.message });
    if (placed.length === 0) return toast('info', 'Add at least one decoration first. Tap the picture!');
    const now = Date.now();
    const emojis = [...new Set(placed.map((p) => p.emoji))].join(' ');
    const ok = await save('memories', { id: newId('mem'), title: `Remembering ${w.value}`, message: `${m.value}\n\n${emojis}`, kind: 'celebration', mood: '💖', color: '#ffd24a', plant: 'marigold', destinationId, growth: 1, wateredOn: [], createdAt: now, updatedAt: now });
    if (ok) { toast('success', 'Your memory decoration was saved to the Memory Garden.'); onDone(); }
  };

  const palette = useMemo(() => items, [items]);
  return (
    <div className="space-y-4" data-testid="decorate">
      <div role="group" aria-label="Decorations" className="flex flex-wrap gap-2">
        {palette.map((it) => (
          <button key={it.id} aria-pressed={sel === it.id} className="chip" onClick={() => setSel(it.id)} data-testid={`deco-${it.id}`}>
            <span aria-hidden="true" className="text-xl">{it.emoji}</span> {it.label}
          </button>
        ))}
        <Button size="sm" variant="secondary" onClick={autoPlace}>➕ Add one for me</Button>
        <Button size="sm" variant="secondary" onClick={() => setPlaced((p) => p.slice(0, -1))} disabled={!placed.length}>↩️ Undo</Button>
        <Button size="sm" variant="secondary" onClick={() => setPlaced([])} disabled={!placed.length}>🧹 Clear</Button>
      </div>
      <div ref={area} onClick={onArea} className="relative aspect-[16/10] w-full cursor-copy overflow-hidden rounded-3xl border-4 border-white shadow-inner" style={{ background }} data-testid="decorate-area" aria-label={`Decoration scene with ${placed.length} items. Tap the picture to place the selected decoration.`} role="group">
        {placed.map((p) => (
          <button key={p.key} data-placed type="button" onClick={(e) => { e.stopPropagation(); setPlaced((arr) => arr.filter((x) => x.key !== p.key)); }} aria-label={`${p.label}. Tap to remove.`} className="absolute -translate-x-1/2 -translate-y-1/2 select-none leading-none drop-shadow-lg transition-transform hover:scale-125" style={{ left: `${p.x}%`, top: `${p.y}%`, fontSize: `${p.s * 2.4}rem` }}>
            {p.emoji}
          </button>
        ))}
        {placed.length === 0 && <p className="absolute inset-0 grid place-items-center p-4 text-center text-lg font-semibold text-white/90">Tap anywhere to place your decoration ✨</p>}
      </div>
      {remember && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><p className="text-ink">{prompt}</p></div>
          <TextField label="Who are you remembering?" value={who} onChange={(v) => { setWho(v); setErrs((e) => ({ ...e, who: undefined })); }} maxLength={24} error={errs.who} placeholder="Grandma, my cat Mimi, a friend…" />
          <TextArea label="A warm memory" value={msg} onChange={(v) => { setMsg(v); setErrs((e) => ({ ...e, msg: undefined })); }} maxLength={240} rows={3} error={errs.msg} placeholder="She always hummed while she cooked…" />
        </div>
      )}
      <Button onClick={finish} data-testid="decorate-finish">{remember ? '🌻 Save to my Memory Garden' : '✅ I am happy with it'}</Button>
    </div>
  );
}
