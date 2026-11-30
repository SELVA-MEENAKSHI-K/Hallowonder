import type { CharacterShape, PatternId, Species } from '@/types';
import { PATTERN_COLORS, PATTERN_IDS } from '@/content/paints';

/**
 * Pure rules for moulding a friend. Every setting lives in a friendly range and snaps to steps of 0.05, so no combination can look scary
 * or broken, and data that was saved by an older version, edited by hand or damaged can never put a scene out of range.
 */
export type ShapeKey = 'height' | 'width' | 'head' | 'ears' | 'tail' | 'eyes' | 'cheeks';
export const SHAPE_KEYS: readonly ShapeKey[] = ['height', 'width', 'head', 'ears', 'tail', 'eyes', 'cheeks'];

export interface Range {
  min: number;
  max: number;
  step: number;
  def: number;
}

export const RANGES: Record<ShapeKey, Range> = {
  height: { min: 0.85, max: 1.2, step: 0.05, def: 1 },
  width: { min: 0.85, max: 1.25, step: 0.05, def: 1 },
  head: { min: 0.85, max: 1.25, step: 0.05, def: 1 },
  ears: { min: 0.6, max: 1.5, step: 0.05, def: 1 },
  tail: { min: 0.6, max: 1.5, step: 0.05, def: 1 },
  eyes: { min: 0.9, max: 1.25, step: 0.05, def: 1 },
  cheeks: { min: 0, max: 1, step: 0.05, def: 0.4 },
};

export const DEFAULT_SHAPE: CharacterShape = {
  height: 1,
  width: 1,
  head: 1,
  ears: 1,
  tail: 1,
  eyes: 1,
  cheeks: 0.4,
  pattern: 'none',
  patternColor: PATTERN_COLORS[0],
};

const round2 = (v: number) => Math.round(v * 100) / 100;

/** Clamps to the range and snaps to the step. Anything that is not a finite number becomes the default. */
export function clampValue(key: ShapeKey, v: unknown): number {
  const r = RANGES[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) return r.def;
  const stepped = Math.round((v - r.min) / r.step) * r.step + r.min;
  return round2(Math.min(r.max, Math.max(r.min, stepped)));
}

const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s);

/** Turns whatever was saved (nothing, a few fields, rubbish) into a complete, in-range shape. Never throws and never changes its input. */
export function normaliseShape(input: unknown): CharacterShape {
  const o = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const out: CharacterShape = { ...DEFAULT_SHAPE };
  for (const k of SHAPE_KEYS) out[k] = clampValue(k, o[k]);
  out.pattern = PATTERN_IDS.includes(o.pattern as PatternId) ? (o.pattern as PatternId) : 'none';
  out.patternColor = isHex(o.patternColor) ? o.patternColor : DEFAULT_SHAPE.patternColor;
  return out;
}

export function setShapeValue(shape: CharacterShape, key: ShapeKey, v: number): CharacterShape {
  return { ...shape, [key]: clampValue(key, v) };
}

export function setPattern(shape: CharacterShape, pattern: PatternId, patternColor?: string): CharacterShape {
  return { ...shape, pattern: PATTERN_IDS.includes(pattern) ? pattern : 'none', patternColor: isHex(patternColor) ? patternColor : shape.patternColor };
}

export function isDefaultShape(shape: CharacterShape): boolean {
  const s = normaliseShape(shape);
  return SHAPE_KEYS.every((k) => s[k] === DEFAULT_SHAPE[k]) && s.pattern === 'none';
}

/** Which settings a species has a part for. Ears are for the bat and the cat; every species has an "extra part" for `tail`. */
export function appliesTo(species: Species, key: ShapeKey): boolean {
  if (key === 'ears') return species === 'bat' || species === 'cat';
  return true;
}

const TAIL_LABEL: Record<Species, string> = { ghost: 'Wisp', pumpkin: 'Stem', bat: 'Wings', cat: 'Tail', cloud: 'Puffs', dragon: 'Tail and wings' };

/** The name the explorer sees for a setting on this species. */
export function partLabel(species: Species, key: ShapeKey): string {
  switch (key) {
    case 'height': return 'Height';
    case 'width': return 'Width';
    case 'head': return 'Head size';
    case 'ears': return 'Ears';
    case 'tail': return TAIL_LABEL[species];
    case 'eyes': return 'Eye size';
    case 'cheeks': return 'Cheeks';
  }
}

/** A short line for the live region, for example "Height, 1.10". */
export function describeChange(species: Species, key: ShapeKey, v: number): string {
  return `${partLabel(species, key)}, ${clampValue(key, v).toFixed(2)}`;
}
