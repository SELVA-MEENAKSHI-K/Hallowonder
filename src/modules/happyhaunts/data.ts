import type { CharacterDance, CharacterShape, HauntCharacter, MoveId, Tempo } from '@/types';
import { MAX_MOVES, MOVE_IDS, TEMPOS } from '@/content/moves';
import { isDefaultShape, normaliseShape } from './sculpt/shape';

/** A friend being made: everything a saved friend has except the fields the save step fills in. */
export type CharacterDraft = Omit<HauntCharacter, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: number };

const TEMPO_IDS = TEMPOS.map((t) => t.id);

/** A complete, valid dance from whatever was saved. Unknown moves are dropped and the list is cut to 8. */
export function normaliseDance(input: unknown): CharacterDance {
  const o = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const moves = Array.isArray(o.moves) ? (o.moves.filter((m) => MOVE_IDS.includes(m as MoveId)) as MoveId[]).slice(0, MAX_MOVES) : [];
  const tempo: Tempo = TEMPO_IDS.includes(o.tempo as Tempo) ? (o.tempo as Tempo) : 'medium';
  return { moves, tempo };
}

/** The shape and dance of a saved friend, with defaults filled in. Older friends, which have neither, get the defaults. */
export function readExtras(c: Partial<HauntCharacter> | null | undefined): { shape: CharacterShape; dance: CharacterDance } {
  return { shape: normaliseShape(c?.shape), dance: normaliseDance(c?.dance) };
}

/**
 * Builds the object that is saved. Fields that carry nothing new are left out entirely (never set to `undefined`), because Firestore
 * rejects `undefined` and because older friends should stay exactly as small as they were.
 */
export function toSavedCharacter(draft: CharacterDraft, id: string, now: number): HauntCharacter {
  const { shape, dance, inspiredBy, ...rest } = draft;
  const out: HauntCharacter = { ...rest, id, createdAt: draft.createdAt ?? now, updatedAt: now };
  if (inspiredBy !== undefined) out.inspiredBy = inspiredBy;
  const s = normaliseShape(shape);
  if (shape && !isDefaultShape(s)) out.shape = s;
  const d = normaliseDance(dance);
  if (d.moves.length > 0 || d.tempo !== 'medium') out.dance = d;
  return out;
}
