import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ChipGroup, ColorSwatches, TextField } from '@/components/ui/Fields';
import { ACCESSORIES, COSTUMES, EXPRESSIONS, PALETTE, PERSONALITIES, SPECIES, STARTER_FRIENDS } from '@/content/characters';
import { EGGS } from '@/content/eggs';
import { MOVES, TEMPOS, MAX_MOVES } from '@/content/moves';
import { PATTERNS } from '@/content/paints';
import { CharacterBadge } from '../HappyHaunts.glade';
import { RANGES, SHAPE_KEYS, appliesTo, partLabel, type ShapeKey } from '../sculpt/shape';
import type { HauntCharacter } from '@/types';
import type { CharacterDraft } from '../data';
import type { MoveId, Tempo } from '@/types';

interface Props {
  characters: HauntCharacter[];
  draft: CharacterDraft | null;
  nameError?: string | null;
  catchError?: string | null;
  onNew: () => void;
  onAdopt: (key: string) => void;
  onChooseEgg: (speciesOrKey: string) => void;
  onField: <K extends keyof CharacterDraft>(key: K, v: CharacterDraft[K]) => void;
  onShapeValue: (key: ShapeKey, v: number) => void;
  onPattern: (id: string) => void;
  onTeach: (id: MoveId) => void;
  onRemoveMove: (i: number) => void;
  onTempo: (t: Tempo) => void;
  onSave: () => void;
  onCancel: () => void;
  onEdit: (c: HauntCharacter) => void;
  onCopy: (c: HauntCharacter) => void;
  onDelete: (c: HauntCharacter) => void;
}

/** The no-WebGL twin of the whole glade journey: choosing and "warming" an egg, moulding, dressing, dancing,
 * naming and saving, and the friend list, as an ordinary form-like page. Nothing here needs 3D. */
export function Workshop2D({ characters, draft, nameError, catchError, onNew, onAdopt, onChooseEgg, onField, onShapeValue, onPattern, onTeach, onRemoveMove, onTempo, onSave, onCancel, onEdit, onCopy, onDelete }: Props) {
  const [del, setDel] = useState<HauntCharacter | null>(null);
  if (!draft) {
    return (
      <div className="space-y-4" data-testid="workshop-2d">
        <div className="flex flex-wrap gap-3">
          <Button onClick={onNew} data-testid="new-character">✨ Choose an egg</Button>
        </div>
        {characters.length === 0 ? (
          <EmptyState emoji="👻" title="No friends here yet" text="Choose an egg to hatch your first friend." action={<Button onClick={onNew}>✨ Choose an egg</Button>} />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2" data-testid="character-list">
            {characters.map((c) => (
              <li key={c.id} className="panel flex items-center gap-3 p-3" aria-label={`Profile card for ${c.name}`}>
                <CharacterBadge c={c} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-lg font-extrabold text-ink">{c.name}</h3>
                  <p className="text-sm text-violet">{SPECIES.find((s) => s.id === c.species)?.label}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => onEdit(c)}>✏️ Edit</Button>
                  <Button size="sm" variant="secondary" onClick={() => onCopy(c)}>📄 Copy</Button>
                  <Button size="sm" variant="danger" onClick={() => setDel(c)} aria-label={`Delete ${c.name}`}>🗑️</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="panel p-4">
          <h2 className="mb-2 text-xl font-extrabold text-ink">Faraway eggs</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {STARTER_FRIENDS.map((s) => (
              <li key={s.key}>
                <Button size="sm" variant="secondary" onClick={() => onAdopt(s.key)} data-testid={`adopt-${s.key}`}>Adopt {s.name.split(' ')[0]}</Button>
              </li>
            ))}
          </ul>
        </div>
        {del && (
          <div className="panel fixed inset-x-4 bottom-4 z-50 p-4 sm:inset-x-auto sm:right-4 sm:w-96">
            <p className="font-bold">Say goodbye to {del.name}?</p>
            <p className="text-sm">This friend will be removed from your collection.</p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setDel(null)}>Keep it</Button>
              <Button size="sm" variant="danger" onClick={() => { onDelete(del); setDel(null); }}>Yes, remove it</Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const shape = draft.shape;
  const hatched = !!draft.id || true; // the 2D workshop skips the egg animation and goes straight to the form
  void hatched;
  return (
    <form className="panel space-y-5 p-5" data-testid="workshop-2d" onSubmit={(e) => { e.preventDefault(); onSave(); }} noValidate>
      <h2 className="text-2xl font-extrabold text-ink">{draft.id ? 'Edit your friend' : 'Hatch and make a friend'}</h2>
      {!draft.id && (
        <div role="radiogroup" aria-label="Choose an egg">
          <span className="label">Choose an egg</span>
          <div className="flex flex-wrap gap-2">
            {EGGS.map((e) => (
              <button key={e.species} type="button" role="radio" aria-checked={draft.species === e.species} className="chip" onClick={() => onChooseEgg(e.species)}>
                {e.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <TextField label="Name" value={draft.name} onChange={(v) => onField('name', v)} maxLength={24} error={nameError} hint="Up to 24 letters." />
      <ChipGroup label="What are they?" value={draft.species} onChange={(v) => onField('species', v)} options={SPECIES.map((s) => ({ id: s.id, label: s.label, emoji: s.emoji }))} />
      <ChipGroup label="Personality" value={draft.personality} onChange={(v) => onField('personality', v)} options={PERSONALITIES.map((p) => ({ id: p, label: p }))} />
      <TextField label="Favourite saying" value={draft.catchphrase} onChange={(v) => onField('catchphrase', v)} maxLength={60} error={catchError} />
      <ColorSwatches label="Body colour" value={draft.color} onChange={(v) => onField('color', v)} colors={PALETTE} />

      <fieldset className="space-y-2">
        <legend className="label">Moonclay Pond: mould the shape</legend>
        {SHAPE_KEYS.filter((k) => appliesTo(draft.species, k)).map((k) => (
          <div key={k} className="flex items-center gap-2">
            <label className="w-28 shrink-0 text-sm font-semibold" htmlFor={`ws-shape-${k}`}>{partLabel(draft.species, k)}</label>
            <input id={`ws-shape-${k}`} type="range" min={RANGES[k].min} max={RANGES[k].max} step={RANGES[k].step} value={shape?.[k] ?? RANGES[k].def} onChange={(e) => onShapeValue(k, Number(e.target.value))} className="w-full" />
          </div>
        ))}
        <ChipGroup label="Pattern" value={shape?.pattern ?? 'none'} onChange={onPattern} options={PATTERNS} />
      </fieldset>

      <ChipGroup label="Costume" value={draft.costume} onChange={(v) => onField('costume', v)} options={COSTUMES} />
      <ChipGroup label="Accessory" value={draft.accessory} onChange={(v) => onField('accessory', v)} options={ACCESSORIES} />
      <ChipGroup label="Expression" value={draft.expression} onChange={(v) => onField('expression', v)} options={EXPRESSIONS} />

      <fieldset className="space-y-2">
        <legend className="label">Dance Floor: teach up to 8 moves</legend>
        <div className="flex flex-wrap gap-2">
          {MOVES.map((m) => (
            <button key={m.id} type="button" className="chip" onClick={() => onTeach(m.id)}>{m.emoji} {m.label}</button>
          ))}
        </div>
        <ul className="flex flex-wrap gap-2">
          {Array.from({ length: MAX_MOVES }, (_, i) => (
            <li key={i}>
              {draft.dance?.moves[i] ? (
                <button type="button" className="chip" onClick={() => onRemoveMove(i)}>{i + 1}. {MOVES.find((m) => m.id === draft.dance?.moves[i])?.label} ✕</button>
              ) : (
                <span className="chip opacity-50">{i + 1}. empty</span>
              )}
            </li>
          ))}
        </ul>
        <ChipGroup label="Tempo" value={draft.dance?.tempo ?? 'medium'} onChange={onTempo} options={TEMPOS} />
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" data-testid="save-character">💾 {draft.id ? 'Save changes' : 'Save my friend'}</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
