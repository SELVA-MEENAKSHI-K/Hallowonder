import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ChipGroup, ColorSwatches, SelectField, TextField } from '@/components/ui/Fields';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { Reveal } from '@/components/ui/Reveal';
import { CharacterStage } from '@/three/previews';
import { useAmbient } from '@/three/useAmbient';
import {
  ACCENTS, ACCESSORIES, ANIMATIONS, BLANK_CHARACTER, COSTUMES, EXPRESSIONS, MAX_NAME, PALETTE, PERSONALITIES, SPECIES, STARTER_FRIENDS, characterIntro, type StarterFriend,
} from '@/content/characters';
import { validateName, validateText } from '@/lib/validation';
import { newId } from '@/lib/id';
import { useApp } from '@/store/useApp';
import type { HauntCharacter } from '@/types';

type Draft = Omit<HauntCharacter, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: number };

export function CharacterBadge({ c, size = 64 }: { c: Pick<HauntCharacter, 'color' | 'species' | 'accent'>; size?: number }) {
  const sp = SPECIES.find((s) => s.id === c.species);
  return (
    <span className="grid shrink-0 place-items-center rounded-full border-4 shadow-inner" style={{ width: size, height: size, background: c.color, borderColor: c.accent, fontSize: size * 0.55 }} aria-hidden="true">
      {sp?.emoji}
    </span>
  );
}

export default function HappyHaunts() {
  const characters = useApp((s) => s.characters);
  const save = useApp((s) => s.save);
  const remove = useApp((s) => s.remove);
  const toast = useApp((s) => s.toast);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; catch?: string }>({});
  const [starters, setStarters] = useState(false);
  const [del, setDel] = useState<HauntCharacter | null>(null);
  const [params, setParams] = useSearchParams();
  useAmbient('wonder');
  useEffect(() => {
    if (params.get('new') === '1') {
      setDraft(BLANK_CHARACTER());
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const selected = useMemo(() => characters.find((c) => c.id === selectedId) ?? null, [characters, selectedId]);
  const shown: Draft | HauntCharacter | null = draft ?? selected;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  const startNew = () => {
    setErrors({});
    setSelectedId(null);
    setDraft(BLANK_CHARACTER());
  };
  const adopt = (s: StarterFriend) => {
    const { key: _k, story: _s, ...rest } = s;
    void _k; void _s;
    setDraft({ ...rest });
    setSelectedId(null);
    setErrors({});
    setStarters(false);
    toast('info', `${s.name} is ready for you to customise.`);
  };

  const submit = async () => {
    if (!draft) return;
    const n = validateName(draft.name, 'friend', MAX_NAME);
    const c = validateText(draft.catchphrase, 'catchphrase', 60, false);
    if (!n.ok || !c.ok) {
      setErrors({ name: n.ok ? undefined : n.message, catch: c.ok ? undefined : c.message });
      return;
    }
    const now = Date.now();
    const item: HauntCharacter = { ...draft, name: n.value, catchphrase: c.value || 'Hello, friend!', id: draft.id ?? newId('ch'), createdAt: draft.createdAt ?? now, updatedAt: now };
    if (await save('characters', item)) {
      toast('success', draft.id ? `${item.name} has been updated!` : `${item.name} joined your friends!`);
      setSelectedId(item.id);
      setDraft(null);
    }
  };

  const duplicate = async (c: HauntCharacter) => {
    const now = Date.now();
    const copy: HauntCharacter = { ...c, id: newId('ch'), name: `${c.name} Jr.`.slice(0, MAX_NAME), createdAt: now, updatedAt: now };
    if (await save('characters', copy)) {
      toast('success', `Made a copy: ${copy.name}`);
      setSelectedId(copy.id);
    }
  };

  const preview = shown ?? { ...BLANK_CHARACTER(), name: 'Your new friend' };

  return (
    <PageShell moduleId="happyhaunts" subtitle="Create friendly ghosts, pumpkin pals and magical creatures. Choose how they look, what they wear and how they move." actions={<><Button onClick={startNew} data-testid="new-character">✨ Create a new friend</Button><Button variant="secondary" onClick={() => setStarters(true)} data-testid="meet-starters">🌍 Meet starter friends</Button></>}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <CharacterStage
            testId="character-stage"
            className="h-80 lg:h-[26rem]"
            character={{ species: preview.species, color: preview.color, accent: preview.accent, expression: preview.expression, animation: preview.animation, costume: preview.costume, accessory: preview.accessory }}
          />
          <div className="panel mt-4 p-4" aria-live="polite">
            <h2 className="text-2xl font-extrabold text-ink">{preview.name || 'A brand-new friend'}</h2>
            <p className="text-base">{characterIntro(preview)}</p>
            <p className="mt-1 text-sm font-semibold text-violet">{SPECIES.find((s) => s.id === preview.species)?.label} · {preview.personality}</p>
          </div>
        </div>

        <div>
          {draft ? (
            <form className="panel space-y-5 p-5" onSubmit={(e) => { e.preventDefault(); void submit(); }} noValidate aria-label={draft.id ? 'Edit character' : 'Create character'}>
              <h2 className="text-2xl font-extrabold text-ink">{draft.id ? 'Edit your friend' : 'Create a friend'}</h2>
              <TextField label="Name" value={draft.name} onChange={(v) => { set('name', v); setErrors((e) => ({ ...e, name: undefined })); }} maxLength={MAX_NAME} error={errors.name} placeholder="Give your friend a name" hint={`Up to ${MAX_NAME} letters.`} />
              <ChipGroup label="What are they?" value={draft.species} onChange={(v) => set('species', v)} options={SPECIES.map((s) => ({ id: s.id, label: s.label, emoji: s.emoji }))} />
              <SelectField label="Personality" value={draft.personality} onChange={(v) => set('personality', v)} options={PERSONALITIES.map((p) => ({ id: p, label: p }))} />
              <TextField label="Favourite saying" value={draft.catchphrase} onChange={(v) => { set('catchphrase', v); setErrors((e) => ({ ...e, catch: undefined })); }} maxLength={60} error={errors.catch} />
              <ColorSwatches label="Body colour" value={draft.color} onChange={(v) => set('color', v)} colors={PALETTE} />
              <ColorSwatches label="Costume colour" value={draft.accent} onChange={(v) => set('accent', v)} colors={ACCENTS} />
              <ChipGroup label="Costume" value={draft.costume} onChange={(v) => set('costume', v)} options={COSTUMES} />
              <ChipGroup label="Accessory" value={draft.accessory} onChange={(v) => set('accessory', v)} options={ACCESSORIES} />
              <ChipGroup label="Expression" value={draft.expression} onChange={(v) => set('expression', v)} options={EXPRESSIONS} />
              <ChipGroup label="Favourite move" value={draft.animation} onChange={(v) => set('animation', v)} options={ANIMATIONS} />
              <div className="flex flex-wrap gap-3">
                <Button type="submit" data-testid="save-character">💾 {draft.id ? 'Save changes' : 'Save my friend'}</Button>
                <Button variant="secondary" onClick={() => setDraft(null)}>Cancel</Button>
              </div>
            </form>
          ) : (
            <section aria-labelledby="my-friends">
              <h2 id="my-friends" className="mb-3 text-3xl font-extrabold">Your friends ({characters.length})</h2>
              {characters.length === 0 ? (
                <EmptyState emoji="👻" title="No friends here yet" text="Create your first character, or meet a starter friend inspired by faraway places and make them your own." action={<div className="flex flex-wrap justify-center gap-3"><Button onClick={startNew}>✨ Create a friend</Button><Button variant="secondary" onClick={() => setStarters(true)}>Meet starter friends</Button></div>} />
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2" data-testid="character-list">
                  {characters.map((c, i) => (
                    <li key={c.id}>
                      <Reveal delay={i * 0.04}>
                        <article className={`panel flex h-full flex-col gap-3 p-4 ${selectedId === c.id ? 'ring-4 ring-gold' : ''}`} aria-label={`Profile card for ${c.name}`}>
                          <div className="flex items-center gap-3">
                            <CharacterBadge c={c} />
                            <div className="min-w-0">
                              <h3 className="truncate text-xl font-extrabold text-ink">{c.name}</h3>
                              <p className="text-sm font-semibold text-violet">{SPECIES.find((s) => s.id === c.species)?.label}</p>
                            </div>
                          </div>
                          <p className="text-sm">“{c.catchphrase}”</p>
                          <p className="text-sm">{c.personality}{c.inspiredBy ? ` · inspired by ${c.inspiredBy}` : ''}</p>
                          <div className="mt-auto flex flex-wrap gap-2">
                            <Button size="sm" variant="secondary" onClick={() => setSelectedId(c.id)} aria-pressed={selectedId === c.id}>👀 View</Button>
                            <Button size="sm" variant="secondary" onClick={() => { setDraft({ ...c }); setErrors({}); }}>✏️ Edit</Button>
                            <Button size="sm" variant="secondary" onClick={() => duplicate(c)}>📄 Copy</Button>
                            <Button size="sm" variant="danger" onClick={() => setDel(c)} aria-label={`Delete ${c.name}`}>🗑️</Button>
                          </div>
                        </article>
                      </Reveal>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>

      <Modal open={starters} title="Starter friends from around the world" onClose={() => setStarters(false)} wide>
        <p className="mb-3">These are imaginary creatures inspired by the look and feel of different places. They are not meant to represent real people. Pick one and make it your own!</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {STARTER_FRIENDS.map((s) => (
            <li key={s.key} className="rounded-2xl bg-white p-3">
              <div className="flex items-center gap-3">
                <CharacterBadge c={s} size={52} />
                <h3 className="font-display text-lg font-extrabold text-ink">{s.name}</h3>
              </div>
              <p className="mt-2 text-sm">{s.story}</p>
              <Button size="sm" className="mt-2" onClick={() => adopt(s)} data-testid={`adopt-${s.key}`}>Adopt {s.name.split(' ')[0]}</Button>
            </li>
          ))}
        </ul>
      </Modal>

      <ConfirmDialog open={!!del} title={`Say goodbye to ${del?.name}?`} message="This friend will be removed from your collection. You can always create a new one." onCancel={() => setDel(null)} onConfirm={async () => { if (del && (await remove('characters', del.id))) { toast('info', `${del.name} waved goodbye.`); if (selectedId === del.id) setSelectedId(null); } setDel(null); }} />
    </PageShell>
  );
}
