import { useMemo, useState } from 'react';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ChipGroup, ColorSwatches, SelectField, TextArea, TextField } from '@/components/ui/Fields';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { Reveal } from '@/components/ui/Reveal';
import { SceneCanvas, SceneFallback } from '@/three/SceneCanvas';
import { MemoryGardenScene } from '@/three/scenes/MemoryGardenScene';
import { useAmbient } from '@/three/useAmbient';
import { GROWTH_LABEL, MEMORY_COLORS, MEMORY_KINDS, MOODS, PLANTS, PLANT_BY_ID } from '@/content/memory';
import { BADGES } from '@/content/kindness';
import { validateName, validateText } from '@/lib/validation';
import { newId, todayISO } from '@/lib/id';
import { useDestinations } from '@/services/content';
import { useApp } from '@/store/useApp';
import type { Memory, MemoryKind } from '@/types';

interface Draft { id?: string; title: string; message: string; kind: MemoryKind; mood: string; color: string; plant: string; destinationId: string }
const blank = (): Draft => ({ title: '', message: '', kind: 'card', mood: '😊', color: MEMORY_COLORS[0], plant: 'sunflower', destinationId: '' });

export default function MemoryGarden() {
  const memories = useApp((s) => s.memories);
  const progress = useApp((s) => s.progress);
  const save = useApp((s) => s.save);
  const remove = useApp((s) => s.remove);
  const water = useApp((s) => s.waterMemory);
  const toast = useApp((s) => s.toast);
  const { destinations } = useDestinations();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errs, setErrs] = useState<{ title?: string; message?: string }>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [del, setDel] = useState<Memory | null>(null);
  const [burst, setBurst] = useState<string | null>(null);
  useAmbient('garden');

  const today = todayISO();
  const sorted = useMemo(() => [...memories].sort((a, b) => b.createdAt - a.createdAt), [memories]);
  const earned = BADGES.filter((b) => progress.badges.includes(b.id));
  const destName = (id?: string) => destinations.find((d) => d.destinationId === id)?.city;

  const submit = async () => {
    if (!draft) return;
    const t = validateName(draft.title, 'memory title', 40);
    const m = validateText(draft.message, 'memory', 400);
    if (!t.ok || !m.ok) return setErrs({ title: t.ok ? undefined : t.message, message: m.ok ? undefined : m.message });
    const now = Date.now();
    const existing = draft.id ? memories.find((x) => x.id === draft.id) : undefined;
    const item: Memory = { id: draft.id ?? newId('mem'), title: t.value, message: m.value, kind: draft.kind, mood: draft.mood, color: draft.color, plant: draft.plant, destinationId: draft.destinationId || undefined, growth: existing?.growth ?? 1, wateredOn: existing?.wateredOn ?? [], createdAt: existing?.createdAt ?? now, updatedAt: now };
    if (await save('memories', item)) {
      toast('success', existing ? 'Memory updated!' : 'A new plant is growing in your garden!');
      setSelected(item.id);
      setDraft(null);
      setErrs({});
    }
  };

  const celebrate = async (id: string, name: string, emoji: string, desc: string) => {
    setBurst(id);
    setTimeout(() => setBurst(null), 1800);
    toast('success', `${emoji} Hooray for ${name}!`);
    void desc;
  };

  const kindInfo = (k: MemoryKind) => MEMORY_KINDS.find((x) => x.id === k)!;

  return (
    <PageShell moduleId="memory" subtitle="Plant happy memories and watch a magical garden grow. Only you can see it. Water each plant once a day to help it bloom." actions={<Button onClick={() => { setErrs({}); setDraft(blank()); }} data-testid="new-memory">🌱 Plant a memory</Button>}>
      <SceneCanvas
        className="mb-6 h-[46vh] min-h-[320px] overflow-hidden rounded-[28px]"
        label={`Your memory garden with ${memories.length} plant${memories.length === 1 ? '' : 's'} and ${earned.length} floating achievement lantern${earned.length === 1 ? '' : 's'}. The memory list is below.`}
        camera={{ position: [0, 5, 9], fov: 48 }}
        testId="garden-scene"
        fallback={<SceneFallback emojis={['🌻', '🏵️', '🦋', '🌙', '🌱']} from="#6b4bb8" to="#ffb3d1" text={`${memories.length} memories are growing in your garden`} />}
      >
        <MemoryGardenScene memories={sorted} achievements={earned.length} selectedId={selected} onSelect={(id) => { setSelected(id); document.getElementById(`mem-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} />
      </SceneCanvas>

      {sorted.length === 0 ? (
        <EmptyState emoji="🌱" title="Your garden is ready for its first seed" text="Plant a happy memory, a kind message, an imaginary celebration or something you discovered. Each one grows into a plant." action={<Button onClick={() => { setErrs({}); setDraft(blank()); }}>🌱 Plant my first memory</Button>} />
      ) : (
        <section aria-labelledby="mem-list">
          <h2 id="mem-list" className="mb-3 text-3xl font-extrabold">Your memories ({memories.length})</h2>
          <ul className="grid gap-4 md:grid-cols-2" data-testid="memory-list">
            {sorted.map((m, i) => {
              const watered = m.wateredOn.includes(today);
              const plant = PLANT_BY_ID[m.plant];
              return (
                <li key={m.id} id={`mem-${m.id}`}>
                  <Reveal delay={Math.min(i, 5) * 0.04}>
                    <article className={`panel flex h-full flex-col gap-2 p-4 ${selected === m.id ? 'ring-4 ring-gold' : ''}`} style={{ borderTop: `8px solid ${m.color}` }} aria-label={m.title}>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-xl font-extrabold text-ink"><span aria-hidden="true">{m.mood} </span>{m.title}</h3>
                        <span className="text-3xl" aria-hidden="true">{plant?.emoji}</span>
                      </div>
                      <p className="text-sm font-bold text-violet">{kindInfo(m.kind).emoji} {kindInfo(m.kind).label}{m.destinationId ? ` · ${destName(m.destinationId) ?? m.destinationId}` : ''} · {new Date(m.createdAt).toLocaleDateString()}</p>
                      <p className="whitespace-pre-line">{m.message}</p>
                      <div className="mt-1" aria-label={`Growth: ${GROWTH_LABEL[m.growth]}`}>
                        <div className="flex gap-1" aria-hidden="true">{[0, 1, 2, 3].map((g) => <span key={g} className={`h-2 flex-1 rounded-full ${m.growth >= g ? 'bg-mint' : 'bg-[#e0d8f5]'}`} />)}</div>
                        <p className="text-xs font-bold">{plant?.label}: {GROWTH_LABEL[m.growth]}</p>
                      </div>
                      <div className="mt-auto flex flex-wrap gap-2 pt-2">
                        <Button size="sm" variant="secondary" disabled={watered || m.growth >= 3} onClick={async () => { if (await water(m.id)) toast('success', `${m.title} drank some water and grew!`); }} data-testid={`water-${m.id}`}>
                          {m.growth >= 3 ? '🌸 In full bloom' : watered ? '💧 Watered today ✓' : '💧 Water'}
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => { setErrs({}); setDraft({ id: m.id, title: m.title, message: m.message, kind: m.kind, mood: m.mood, color: m.color, plant: m.plant, destinationId: m.destinationId ?? '' }); }}>✏️ Edit</Button>
                        <Button size="sm" variant="danger" onClick={() => setDel(m)} aria-label={`Delete ${m.title}`}>🗑️</Button>
                      </div>
                    </article>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="glass mt-8 p-5" aria-labelledby="ach">
        <h2 id="ach" className="text-2xl font-extrabold">🏮 Creative achievements</h2>
        <p className="text-lavender">Each badge you earn floats above the garden as a lantern. Celebrate it, or turn it into a memory.</p>
        {earned.length === 0 ? (
          <p className="mt-3 text-lg">No lanterns yet. Make a friend, build a family, light a kind lantern or visit a place on the globe, and one will appear!</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="achievements">
            {earned.map((b) => (
              <li key={b.id} className="relative flex items-center gap-3 rounded-2xl bg-gold p-3 text-ink">
                <span className="text-4xl" aria-hidden="true">{b.emoji}</span>
                <span className="min-w-0 flex-1"><span className="block font-display font-bold">{b.name}</span><span className="text-sm">{b.description}</span></span>
                <Button size="sm" variant="secondary" onClick={() => celebrate(b.id, b.name, b.emoji, b.description)} aria-label={`Celebrate ${b.name}`}>🎉</Button>
                <Button size="sm" variant="secondary" onClick={() => { setErrs({}); setDraft({ ...blank(), title: b.name, message: `I earned the ${b.name} lantern: ${b.description}`, kind: 'celebration', mood: '🎉', plant: 'starbloom', color: MEMORY_COLORS[0] }); }} aria-label={`Save ${b.name} as a memory`}>🌱</Button>
                {burst === b.id && <span className="pointer-events-none absolute inset-0 grid place-items-center text-4xl" aria-hidden="true">🎉✨🎊</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={!!draft} title={draft?.id ? 'Edit memory' : 'Plant a memory'} onClose={() => setDraft(null)} wide footer={<><Button variant="secondary" onClick={() => setDraft(null)}>Cancel</Button><Button onClick={submit} data-testid="save-memory">🌱 {draft?.id ? 'Save changes' : 'Plant it'}</Button></>}>
        {draft && (
          <div className="space-y-4">
            <ChipGroup label="What kind of memory?" value={draft.kind} onChange={(v) => setDraft({ ...draft, kind: v })} options={MEMORY_KINDS.map((k) => ({ id: k.id, label: k.label, emoji: k.emoji }))} />
            <TextField label="Title" value={draft.title} onChange={(v) => { setDraft({ ...draft, title: v }); setErrs((e) => ({ ...e, title: undefined })); }} maxLength={40} error={errs.title} placeholder="My best pumpkin day" />
            <TextArea label="Your memory" value={draft.message} onChange={(v) => { setDraft({ ...draft, message: v }); setErrs((e) => ({ ...e, message: undefined })); }} maxLength={400} error={errs.message} hint={kindInfo(draft.kind).prompt} />
            <ChipGroup label="How does it feel?" value={draft.mood} onChange={(v) => setDraft({ ...draft, mood: v })} options={MOODS.map((m) => ({ id: m, label: m }))} />
            <ColorSwatches label="Card colour" value={draft.color} onChange={(v) => setDraft({ ...draft, color: v })} colors={MEMORY_COLORS} />
            <ChipGroup label="Which plant will grow?" value={draft.plant} onChange={(v) => setDraft({ ...draft, plant: v })} options={PLANTS.map((p) => ({ id: p.id, label: p.label, emoji: p.emoji }))} />
            <SelectField label="Is it from a place you explored? (optional)" value={draft.destinationId} onChange={(v) => setDraft({ ...draft, destinationId: v })} options={[{ id: '', label: 'No particular place' }, ...destinations.map((d) => ({ id: d.destinationId, label: `${d.city}, ${d.country}` }))]} />
            <p className="rounded-2xl bg-[#eee8ff] p-3 text-sm">🔒 Memories are private. They stay in your own space and are never shown to other people.</p>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} title={`Remove “${del?.title}”?`} message="The memory and its plant will be removed from your garden." onCancel={() => setDel(null)} onConfirm={async () => { if (del && (await remove('memories', del.id))) toast('info', 'The memory was removed.'); setDel(null); }} />
    </PageShell>
  );
}
