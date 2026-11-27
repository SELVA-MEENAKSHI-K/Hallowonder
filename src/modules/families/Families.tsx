import { useMemo, useState } from 'react';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ChipGroup, ColorSwatches, SelectField, TextField } from '@/components/ui/Fields';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { Reveal } from '@/components/ui/Reveal';
import { HouseStage } from '@/three/previews';
import { useAmbient } from '@/three/useAmbient';
import { FAMILY_ACTIVITIES, HOME_COLORS, HOME_LOCATIONS, HOME_STYLES, ROLES, TRAITS, familyIntro } from '@/content/families';
import { SPECIES, PALETTE } from '@/content/characters';
import { validateName, validateText } from '@/lib/validation';
import { newId } from '@/lib/id';
import { useApp } from '@/store/useApp';
import type { Family, FamilyMember, MemberRole, Species } from '@/types';

const GENERATIONS: { role: MemberRole; label: string }[] = [
  { role: 'grandparent', label: 'Grandparents' },
  { role: 'parent', label: 'Parents & guardians' },
  { role: 'sibling', label: 'Brothers & sisters' },
];

const EXAMPLE = (): Omit<Family, 'id' | 'createdAt' | 'updatedAt'> => ({
  name: 'Glowberry Family',
  motto: 'Every lantern shines brighter when we share it.',
  homeStyle: 'pumpkin-cottage',
  homeColor: '#ffb35c',
  homeLocation: 'pumpkin-town',
  activitiesDone: [],
  members: [
    { id: newId('m'), name: 'Granny Marigold', role: 'grandparent', trait: 'Tells the best bedtime stories', color: '#ffd24a', species: 'ghost' },
    { id: newId('m'), name: 'Papa Pumpernickel', role: 'parent', trait: 'Bakes cosy pumpkin treats', color: '#ff8a1f', species: 'pumpkin' },
    { id: newId('m'), name: 'Mama Moonbeam', role: 'parent', trait: 'Knows every star by name', color: '#b9a4ff', species: 'cat' },
    { id: newId('m'), name: 'Little Bean', role: 'sibling', trait: 'Makes everyone laugh', color: '#ffb3d1', species: 'ghost' },
    { id: newId('m'), name: 'Pip', role: 'pet', trait: 'Great at hide-and-seek', color: '#8fe3c0', species: 'bat' },
  ],
});

interface FamilyDraft { id?: string; name: string; motto: string; homeStyle: string; homeColor: string; homeLocation: string }
interface MemberDraft { id?: string; name: string; role: MemberRole; trait: string; color: string; species: Species; characterId?: string }

function Node({ m, onOpen }: { m: FamilyMember; onOpen: () => void }) {
  const sp = SPECIES.find((s) => s.id === m.species);
  return (
    <button onClick={onOpen} className="group flex w-28 flex-col items-center gap-1 rounded-2xl bg-white/10 p-2 text-center transition-transform hover:-translate-y-1 hover:bg-white/20" aria-label={`${m.name}, ${ROLES.find((r) => r.id === m.role)?.label}. Open profile`} data-testid="tree-node">
      <span className="grid h-14 w-14 place-items-center rounded-full border-4 border-white text-3xl shadow-lg" style={{ background: m.color }} aria-hidden="true">{sp?.emoji}</span>
      <span className="line-clamp-2 text-sm font-bold leading-tight">{m.name}</span>
      <span className="text-xs text-lavender">{ROLES.find((r) => r.id === m.role)?.label}</span>
    </button>
  );
}

export default function Families() {
  const families = useApp((s) => s.families);
  const characters = useApp((s) => s.characters);
  const save = useApp((s) => s.save);
  const remove = useApp((s) => s.remove);
  const toast = useApp((s) => s.toast);
  const [selId, setSelId] = useState<string | null>(null);
  const [fd, setFd] = useState<FamilyDraft | null>(null);
  const [fErr, setFErr] = useState<{ name?: string; motto?: string }>({});
  const [md, setMd] = useState<MemberDraft | null>(null);
  const [mErr, setMErr] = useState<{ name?: string; trait?: string }>({});
  const [view, setView] = useState<FamilyMember | null>(null);
  const [delFam, setDelFam] = useState<Family | null>(null);
  const [delMember, setDelMember] = useState<FamilyMember | null>(null);
  useAmbient('wonder');

  const family = useMemo(() => families.find((f) => f.id === selId) ?? null, [families, selId]);

  const openNewFamily = () => { setFErr({}); setFd({ name: '', motto: '', homeStyle: 'pumpkin-cottage', homeColor: '#ffb35c', homeLocation: 'pumpkin-town' }); };
  const submitFamily = async () => {
    if (!fd) return;
    const n = validateName(fd.name, 'family', 28);
    const m = validateText(fd.motto, 'family motto', 90, false);
    if (!n.ok || !m.ok) return setFErr({ name: n.ok ? undefined : n.message, motto: m.ok ? undefined : m.message });
    const now = Date.now();
    const existing = fd.id ? families.find((f) => f.id === fd.id) : undefined;
    const item: Family = { ...(existing ?? { members: [], activitiesDone: [], createdAt: now }), id: fd.id ?? newId('fam'), name: n.value, motto: m.value, homeStyle: fd.homeStyle, homeColor: fd.homeColor, homeLocation: fd.homeLocation, updatedAt: now };
    if (await save('families', item)) {
      toast('success', fd.id ? 'Family updated!' : `The ${item.name} has a new home!`);
      setSelId(item.id);
      setFd(null);
    }
  };
  const addExample = async () => {
    const now = Date.now();
    const item: Family = { ...EXAMPLE(), id: newId('fam'), createdAt: now, updatedAt: now };
    if (await save('families', item)) { setSelId(item.id); toast('success', 'The Glowberry Family moved in. Make them your own!'); }
  };

  const openNewMember = () => { setMErr({}); setMd({ name: '', role: 'parent', trait: TRAITS[0], color: PALETTE[2], species: 'ghost' }); };
  const submitMember = async () => {
    if (!md || !family) return;
    const n = validateName(md.name, 'family member', 24);
    const t = validateText(md.trait, 'special thing', 60);
    if (!n.ok || !t.ok) return setMErr({ name: n.ok ? undefined : n.message, trait: t.ok ? undefined : t.message });
    const member: FamilyMember = { id: md.id ?? newId('m'), name: n.value, role: md.role, trait: t.value, color: md.color, species: md.species, characterId: md.characterId };
    const members = md.id ? family.members.map((x) => (x.id === md.id ? member : x)) : [...family.members, member];
    if (await save('families', { ...family, members, updatedAt: Date.now() })) {
      toast('success', md.id ? `${member.name} updated.` : `${member.name} joined the family!`);
      setMd(null);
      setView(null);
    }
  };
  const removeMember = async () => {
    if (!family || !delMember) return;
    if (await save('families', { ...family, members: family.members.filter((m) => m.id !== delMember.id), updatedAt: Date.now() })) toast('info', `${delMember.name} was removed from the tree.`);
    setDelMember(null);
    setView(null);
  };
  const toggleActivity = async (id: string) => {
    if (!family) return;
    const done = family.activitiesDone.includes(id);
    await save('families', { ...family, activitiesDone: done ? family.activitiesDone.filter((a) => a !== id) : [...family.activitiesDone, id], updatedAt: Date.now() });
    if (!done) toast('success', 'What a lovely family moment!');
  };

  const intro = family ? familyIntro(family) : '';
  const placeLabel = (id: string) => HOME_LOCATIONS.find((l) => l.id === id)?.label ?? id;

  return (
    <PageShell moduleId="families" subtitle="Build an imaginary family, grow a tree and give everyone a cosy home somewhere in Dreamland, or in an imaginary street inspired by a faraway city." actions={<Button onClick={openNewFamily} data-testid="new-family">🏡 Create a family</Button>}>
      {families.length === 0 ? (
        <EmptyState emoji="🏡" title="No families yet" text="Every family starts with a name and a home. You can build one from scratch, or let the Glowberry Family move in and make them your own." action={<div className="flex flex-wrap justify-center gap-3"><Button onClick={openNewFamily}>Create a family</Button><Button variant="secondary" onClick={addExample} data-testid="example-family">Meet the Glowberry Family</Button></div>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
          <nav aria-label="Your families">
            <h2 className="mb-2 text-xl font-extrabold">Your families</h2>
            <ul className="space-y-2" data-testid="family-list">
              {families.map((f) => (
                <li key={f.id}>
                  <button onClick={() => setSelId(f.id)} aria-current={selId === f.id} className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left font-display font-bold transition-colors ${selId === f.id ? 'bg-gold text-ink' : 'bg-white/10 hover:bg-white/20'}`}>
                    <span className="h-8 w-8 rounded-full border-2 border-white" style={{ background: f.homeColor }} aria-hidden="true" />
                    <span className="min-w-0"><span className="block truncate">{f.name}</span><span className="block text-xs font-medium opacity-80">{f.members.length} members</span></span>
                  </button>
                </li>
              ))}
            </ul>
            <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={addExample}>Add the example family</Button>
          </nav>

          {!family ? (
            <EmptyState emoji="👈" title="Pick a family" text="Choose a family from the list to see their home, their tree and their activities." />
          ) : (
            <div className="space-y-6">
              <Reveal>
                <section className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" aria-label={`${family.name} home`}>
                  <HouseStage className="h-72" design={{ style: family.homeStyle, color: family.homeColor, roof: '#7c4dff', decor: ['lanterns', 'pumpkins'] }} testId="family-house" />
                  <div className="panel flex flex-col gap-2 p-5">
                    <h2 className="text-3xl font-extrabold text-ink">{family.name}</h2>
                    <p className="text-sm font-bold text-violet">{HOME_STYLES.find((h) => h.id === family.homeStyle)?.label} · {placeLabel(family.homeLocation)}</p>
                    <p data-testid="family-intro">{intro}</p>
                    <div className="mt-auto flex flex-wrap gap-2">
                      <Button size="sm" variant="secondary" onClick={() => { setFErr({}); setFd({ id: family.id, name: family.name, motto: family.motto, homeStyle: family.homeStyle, homeColor: family.homeColor, homeLocation: family.homeLocation }); }}>✏️ Edit family & home</Button>
                      <Button size="sm" variant="danger" onClick={() => setDelFam(family)}>🗑️ Delete</Button>
                    </div>
                  </div>
                </section>
              </Reveal>

              <section className="glass p-5" aria-labelledby="tree-title">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 id="tree-title" className="text-2xl font-extrabold">🌳 Family tree</h2>
                  <Button size="sm" onClick={openNewMember} data-testid="add-member">➕ Add a family member</Button>
                </div>
                {family.members.length === 0 ? (
                  <p className="py-6 text-center text-lg">The tree is waiting for its first leaf. Add a grandparent, parent, sibling, friend or pet!</p>
                ) : (
                  <div className="flex flex-col items-center gap-1" data-testid="family-tree">
                    {GENERATIONS.map((g, gi) => {
                      const row = family.members.filter((m) => m.role === g.role);
                      if (!row.length) return null;
                      const hasBelow = GENERATIONS.slice(gi + 1).some((x) => family.members.some((m) => m.role === x.role));
                      return (
                        <div key={g.role} className="flex flex-col items-center">
                          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-lavender">{g.label}</p>
                          <div className="flex flex-wrap justify-center gap-3 rounded-3xl border-2 border-dashed border-white/25 p-2">
                            {row.map((m) => <Node key={m.id} m={m} onOpen={() => setView(m)} />)}
                          </div>
                          {hasBelow && <div className="h-6 w-1 rounded bg-gold/70" aria-hidden="true" />}
                        </div>
                      );
                    })}
                    {family.members.some((m) => m.role === 'friend' || m.role === 'pet') && (
                      <div className="mt-3 flex flex-col items-center">
                        <p className="mb-1 text-xs font-bold uppercase tracking-widest text-lavender">Friends & pets who feel like family</p>
                        <div className="flex flex-wrap justify-center gap-3 rounded-3xl border-2 border-dotted border-mint/60 p-2">
                          {family.members.filter((m) => m.role === 'friend' || m.role === 'pet').map((m) => <Node key={m.id} m={m} onOpen={() => setView(m)} />)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>

              <section className="panel p-5" aria-labelledby="fam-act">
                <h2 id="fam-act" className="text-2xl font-extrabold text-ink">💞 Positive family activities</h2>
                <p className="mb-3">Tick an activity when your imaginary family has enjoyed it, or when you have tried it with your real family!</p>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {FAMILY_ACTIVITIES.map((a) => {
                    const done = family.activitiesDone.includes(a.id);
                    return (
                      <li key={a.id}>
                        <button onClick={() => toggleActivity(a.id)} aria-pressed={done} className={`flex w-full items-start gap-3 rounded-2xl border-2 p-3 text-left transition-colors ${done ? 'border-mint bg-[#e6fff4]' : 'border-[#cdbff7] bg-white hover:border-violet'}`}>
                          <span className="text-3xl" aria-hidden="true">{done ? '✅' : a.emoji}</span>
                          <span><span className="block font-display font-bold text-ink">{a.title}</span><span className="text-sm">{a.desc}</span></span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          )}
        </div>
      )}

      <Modal open={!!fd} title={fd?.id ? 'Edit family & home' : 'Create a family'} onClose={() => setFd(null)} wide footer={<><Button variant="secondary" onClick={() => setFd(null)}>Cancel</Button><Button onClick={submitFamily} data-testid="save-family">💾 Save family</Button></>}>
        {fd && (
          <div className="space-y-4">
            <TextField label="Family name" value={fd.name} onChange={(v) => { setFd({ ...fd, name: v }); setFErr((e) => ({ ...e, name: undefined })); }} maxLength={28} error={fErr.name} placeholder="The Glowberry Family" />
            <TextField label="Family motto (optional)" value={fd.motto} onChange={(v) => setFd({ ...fd, motto: v })} maxLength={90} error={fErr.motto} placeholder="A little sentence your family lives by" />
            <ChipGroup label="Home style" value={fd.homeStyle} onChange={(v) => setFd({ ...fd, homeStyle: v })} options={HOME_STYLES.map((h) => ({ id: h.id, label: h.label, emoji: h.emoji }))} />
            <ColorSwatches label="Home colour" value={fd.homeColor} onChange={(v) => setFd({ ...fd, homeColor: v })} colors={HOME_COLORS} />
            <SelectField label="Where is the home?" value={fd.homeLocation} onChange={(v) => setFd({ ...fd, homeLocation: v })} options={HOME_LOCATIONS.map((l) => ({ id: l.id, label: l.label }))} />
          </div>
        )}
      </Modal>

      <Modal open={!!md} title={md?.id ? 'Edit family member' : 'Add a family member'} onClose={() => setMd(null)} wide footer={<><Button variant="secondary" onClick={() => setMd(null)}>Cancel</Button><Button onClick={submitMember} data-testid="save-member">💾 Save member</Button></>}>
        {md && (
          <div className="space-y-4">
            <TextField label="Name" value={md.name} onChange={(v) => { setMd({ ...md, name: v }); setMErr((e) => ({ ...e, name: undefined })); }} maxLength={24} error={mErr.name} placeholder="Granny Marigold" />
            <ChipGroup label="Who are they?" value={md.role} onChange={(v) => setMd({ ...md, role: v })} options={ROLES.map((r) => ({ id: r.id, label: r.label, emoji: r.emoji }))} />
            <SelectField label="What are they wonderful at?" value={md.trait} onChange={(v) => setMd({ ...md, trait: v })} options={[...new Set([md.trait, ...TRAITS])].map((t) => ({ id: t, label: t }))} />
            {mErr.trait && <p role="alert" className="text-sm font-bold text-[#a01030]">{mErr.trait}</p>}
            <ChipGroup label="What are they?" value={md.species} onChange={(v) => setMd({ ...md, species: v })} options={SPECIES.map((s) => ({ id: s.id, label: s.label, emoji: s.emoji }))} />
            <ColorSwatches label="Favourite colour" value={md.color} onChange={(v) => setMd({ ...md, color: v })} colors={PALETTE} />
            {characters.length > 0 && (
              <SelectField label="Link a HappyHaunts friend (optional)" value={md.characterId ?? ''} onChange={(v) => {
                const c = characters.find((x) => x.id === v);
                setMd(c ? { ...md, characterId: v, species: c.species, color: c.color, name: md.name || c.name } : { ...md, characterId: undefined });
              }} options={[{ id: '', label: 'No link' }, ...characters.map((c) => ({ id: c.id, label: c.name }))]} />
            )}
          </div>
        )}
      </Modal>

      <Modal open={!!view} title={view?.name ?? ''} onClose={() => setView(null)} footer={view && <><Button variant="secondary" onClick={() => { setMErr({}); setMd({ ...view }); setView(null); }}>✏️ Edit</Button><Button variant="danger" onClick={() => { setDelMember(view); setView(null); }}>🗑️ Remove</Button></>}>
        {view && (
          <div className="flex items-start gap-4">
            <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full border-4 border-white text-5xl shadow-lg" style={{ background: view.color }} aria-hidden="true">{SPECIES.find((s) => s.id === view.species)?.emoji}</span>
            <div>
              <p className="font-display text-sm font-bold text-violet">{ROLES.find((r) => r.id === view.role)?.label}</p>
              <p className="mt-1">Hi! I’m {view.name}. {view.trait}.</p>
              {view.characterId && <p className="mt-1 text-sm">Linked friend: {characters.find((c) => c.id === view.characterId)?.name ?? 'a HappyHaunts friend'}</p>}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!delFam} title={`Delete the ${delFam?.name}?`} message="The family, its tree and its home will be removed." onCancel={() => setDelFam(null)} onConfirm={async () => { if (delFam && (await remove('families', delFam.id))) { toast('info', 'The family was removed.'); if (selId === delFam.id) setSelId(null); } setDelFam(null); }} />
      <ConfirmDialog open={!!delMember} title={`Remove ${delMember?.name}?`} message="They will be taken off the family tree." onCancel={() => setDelMember(null)} onConfirm={removeMember} />
    </PageShell>
  );
}
