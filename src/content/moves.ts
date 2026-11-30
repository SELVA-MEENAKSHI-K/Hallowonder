import type { MoveId, Tempo } from '@/types';

/** The eight moves a friend can be taught, in the order the pads are laid out. */
export const MOVES: { id: MoveId; label: string; emoji: string }[] = [
  { id: 'hop', label: 'Hop', emoji: '🐰' },
  { id: 'sway', label: 'Sway', emoji: '🌊' },
  { id: 'spin', label: 'Spin', emoji: '🌀' },
  { id: 'wave', label: 'Wave', emoji: '👋' },
  { id: 'clap', label: 'Clap', emoji: '👏' },
  { id: 'wiggle', label: 'Wiggle', emoji: '🪱' },
  { id: 'bow', label: 'Bow', emoji: '🙇' },
  { id: 'jazz', label: 'Jazz hands', emoji: '🙌' },
];

export const MOVE_IDS: readonly MoveId[] = MOVES.map((m) => m.id);

/** Three tempos. The fastest is 120 beats a minute: two soft pulses a second, so nothing flashes more than 3 times a second. */
export const TEMPOS: { id: Tempo; label: string; bpm: number }[] = [
  { id: 'slow', label: 'Slow', bpm: 70 },
  { id: 'medium', label: 'Medium', bpm: 96 },
  { id: 'fast', label: 'Fast', bpm: 120 },
];

export const MAX_MOVES = 8;
