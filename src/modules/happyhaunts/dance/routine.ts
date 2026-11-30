import type { MoveId, Species, Tempo } from '@/types';
import { MAX_MOVES, MOVE_IDS, TEMPOS } from '@/content/moves';
import { movePose, REST_POSE, type Pose } from './moves';

/** Teaching and playing a routine. Up to 8 moves, one per beat. There is no "right" order and nothing is ever judged. */
export const beatSeconds = (tempo: Tempo): number => 60 / (TEMPOS.find((t) => t.id === tempo)?.bpm ?? 96);

const known = (id: unknown): id is MoveId => MOVE_IDS.includes(id as MoveId);

/** Adds a move to the end. A full routine, or an unknown move, leaves it as it was. */
export function addMove(moves: readonly MoveId[], id: MoveId): MoveId[] {
  return moves.length >= MAX_MOVES || !known(id) ? [...moves] : [...moves, id];
}

export function replaceMove(moves: readonly MoveId[], index: number, id: MoveId): MoveId[] {
  if (!known(id) || !Number.isInteger(index) || index < 0 || index >= moves.length) return [...moves];
  return moves.map((m, i) => (i === index ? id : m));
}

export function removeMove(moves: readonly MoveId[], index: number): MoveId[] {
  if (!Number.isInteger(index) || index < 0 || index >= moves.length) return [...moves];
  return moves.filter((_, i) => i !== index);
}

/** Adds to the first empty lantern, or, with a lantern chosen, replaces the move there. */
export function teach(moves: readonly MoveId[], id: MoveId, selected: number | null): MoveId[] {
  return selected !== null && selected >= 0 && selected < moves.length ? replaceMove(moves, selected, id) : addMove(moves, id);
}

/** The whole routine, then one bow at the end, in seconds. An empty routine has no length. */
export function routineSeconds(moves: readonly MoveId[], tempo: Tempo): number {
  return moves.length === 0 ? 0 : (moves.length + 1) * beatSeconds(tempo);
}

export interface RoutineSample {
  pose: Pose;
  /** The beat being danced (0-based), the bow is `moves.length`, and -1 when nothing is playing. */
  beat: number;
  /** The move being danced, `'finale'` for the closing bow, or null. */
  move: MoveId | 'finale' | null;
  finished: boolean;
}

/** The pose `t` seconds after the routine started. Before it starts or after the bow the friend is at rest. */
export function sampleRoutine(species: Species, moves: readonly MoveId[], tempo: Tempo, t: number): RoutineSample {
  const rest: RoutineSample = { pose: { ...REST_POSE }, beat: -1, move: null, finished: true };
  if (moves.length === 0 || !Number.isFinite(t) || t < 0) return { ...rest, finished: moves.length === 0 };
  const bs = beatSeconds(tempo);
  const k = Math.floor(t / bs);
  const phase = t / bs - k;
  if (k < moves.length) return { pose: movePose(moves[k], phase, species), beat: k, move: moves[k], finished: false };
  if (k === moves.length) return { pose: movePose('bow', phase, species), beat: k, move: 'finale', finished: false };
  return rest;
}
