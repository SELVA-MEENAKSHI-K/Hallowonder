import type { PatternId } from '@/types';

/** Four paint choices at the Moonclay Pond (the first is "none"). */
export const PATTERNS: { id: PatternId; label: string; emoji: string }[] = [
  { id: 'none', label: 'Plain', emoji: '⚪' },
  { id: 'spots', label: 'Spots', emoji: '🔴' },
  { id: 'stripes', label: 'Stripes', emoji: '🟣' },
  { id: 'stars', label: 'Stars', emoji: '⭐' },
];

export const PATTERN_IDS: readonly PatternId[] = PATTERNS.map((p) => p.id);

/** Pattern colours: the same six accent colours used for costumes. */
export const PATTERN_COLORS = ['#ff8a1f', '#7c4dff', '#ff7bb8', '#2fbf8f', '#ffd24a', '#4aa8ff'];
