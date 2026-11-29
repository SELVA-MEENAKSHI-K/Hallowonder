import type { AnimationKind, Expression, Family, FamilyMember, HauntCharacter, MemberRole, Species } from '@/types';
import { ANIMATIONS, BLANK_CHARACTER, EXPRESSIONS, SPECIES, STARTER_FRIENDS } from '@/content/characters';
import type { Quality } from '@/lib/device';

/** A character or family member, normalised so any scene can draw it, whatever the saved data looks like. Pure: no React, no three.js. */
export interface CastMember {
  /** A character id, a family-member id, or `starter:<key>`. Unique within one cast. */
  id: string;
  source: 'character' | 'family' | 'starter';
  /** Set when a family member is linked to a HappyHaunts character. */
  characterId?: string;
  name: string;
  species: Species;
  color: string;
  accent: string;
  costume: string;
  accessory: string;
  expression: Expression;
  animation: AnimationKind;
}

export interface CastOptions {
  /** Return at most this many members. */
  limit?: number;
  /** Ids to put first (unknown ids are ignored). */
  prefer?: readonly string[];
  /** Fall back to the starter friends when the explorer has nobody yet (default true), so a scene is never empty. */
  includeStarters?: boolean;
  /**
   * A family member linked to a character is the same friend, so by default it is not listed twice (default true).
   * With false it appears with the character's look and the member's own name.
   */
  dedupeLinked?: boolean;
}

/** How many characters may be fully animated at once, by device tier. The rest are drawn still. */
export const ANIMATED_LIMIT: Record<Quality, number> = { high: 6, medium: 4, low: 2 };
export const animatedLimit = (q: Quality): number => ANIMATED_LIMIT[q];

/** Walking speed in world units per second, by species. */
export const SPECIES_SPEED: Record<Species, number> = { ghost: 0.9, pumpkin: 0.8, bat: 1.1, cat: 1.2, cloud: 0.7, dragon: 0.9 };

const SPECIES_IDS = new Set<string>(SPECIES.map((s) => s.id));
const EXPRESSION_IDS = new Set<string>(EXPRESSIONS.map((e) => e.id));
const ANIMATION_IDS = new Set<string>(ANIMATIONS.map((a) => a.id));

const ROLE_ACCENT: Record<MemberRole, string> = { grandparent: '#ffd24a', parent: '#ff8a1f', sibling: '#ff7bb8', friend: '#2fbf8f', pet: '#4aa8ff' };
const ROLE_ANIMATION: Record<MemberRole, AnimationKind> = { grandparent: 'wave', parent: 'wave', sibling: 'dance', friend: 'float', pet: 'bounce' };

const str = (v: unknown, fallback: string): string => (typeof v === 'string' && v.trim() !== '' ? v : fallback);
const pick = <T extends string>(v: unknown, allowed: Set<string>, fallback: T): T => (typeof v === 'string' && allowed.has(v) ? (v as T) : fallback);

/** Normalises a saved character. Missing, empty or unknown values get the defaults, and the input is never changed. */
export function fromCharacter(c: Partial<HauntCharacter>, fallbackId = 'character'): CastMember {
  const d = BLANK_CHARACTER();
  return {
    id: str(c.id, fallbackId),
    source: 'character',
    name: str(c.name, 'Friend'),
    species: pick<Species>(c.species, SPECIES_IDS, d.species),
    color: str(c.color, d.color),
    accent: str(c.accent, d.accent),
    costume: str(c.costume, d.costume),
    accessory: str(c.accessory, d.accessory),
    expression: pick<Expression>(c.expression, EXPRESSION_IDS, d.expression),
    animation: pick<AnimationKind>(c.animation, ANIMATION_IDS, d.animation),
  };
}

/** Normalises a family member. A linked character, when it still exists, lends its look. */
export function fromFamilyMember(m: Partial<FamilyMember>, linked?: Partial<HauntCharacter>, fallbackId = 'member'): CastMember {
  const role = (m.role && m.role in ROLE_ACCENT ? m.role : 'friend') as MemberRole;
  if (linked) {
    const look = fromCharacter(linked);
    return { ...look, id: str(m.id, fallbackId), source: 'family', characterId: look.id, name: str(m.name, look.name) };
  }
  const d = BLANK_CHARACTER();
  return {
    id: str(m.id, fallbackId),
    source: 'family',
    characterId: typeof m.characterId === 'string' ? m.characterId : undefined,
    name: str(m.name, 'Friend'),
    species: pick<Species>(m.species, SPECIES_IDS, d.species),
    color: str(m.color, d.color),
    accent: ROLE_ACCENT[role],
    costume: 'none',
    accessory: 'none',
    expression: 'happy',
    animation: ROLE_ANIMATION[role],
  };
}

function starters(): CastMember[] {
  return STARTER_FRIENDS.map((s) => ({
    ...fromCharacter({ ...s, id: `starter:${s.key}` }),
    source: 'starter' as const,
  }));
}

/**
 * Builds the cast: the explorer's characters first, then family members, then (only if that is empty) the starter friends.
 * Pure and deterministic, so scenes get the same cast for the same saved data.
 */
export function buildCast(characters: readonly Partial<HauntCharacter>[], families: readonly Partial<Family>[], options: CastOptions = {}): CastMember[] {
  const { limit, prefer, includeStarters = true, dedupeLinked = true } = options;
  const byId = new Map<string, Partial<HauntCharacter>>();
  const out: CastMember[] = [];
  characters.forEach((c, i) => {
    if (typeof c.id === 'string') byId.set(c.id, c);
    out.push(fromCharacter(c, `character-${i}`));
  });
  families.forEach((f, fi) => {
    (f.members ?? []).forEach((m, mi) => {
      const linked = typeof m.characterId === 'string' ? byId.get(m.characterId) : undefined;
      if (linked && dedupeLinked) return;
      out.push(fromFamilyMember(m, linked, `member-${fi}-${mi}`));
    });
  });
  let list = out.length === 0 && includeStarters ? starters() : out;
  if (prefer && prefer.length) {
    const rank = new Map(prefer.map((id, i) => [id, i] as const));
    const first = list.filter((m) => rank.has(m.id)).sort((a, b) => (rank.get(a.id) as number) - (rank.get(b.id) as number));
    list = [...first, ...list.filter((m) => !rank.has(m.id))];
  }
  return typeof limit === 'number' ? list.slice(0, Math.max(0, limit)) : list;
}
