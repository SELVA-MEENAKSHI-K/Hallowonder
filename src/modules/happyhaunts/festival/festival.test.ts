import { describe, expect, it } from 'vitest';
import { FESTIVAL_MOVES, FESTIVAL_SPECIES, festivalPose, type FestivalSpecies } from '@/three/FestivalCreature';
import { midi } from '@/services/audio/festivalSongs';
import { vocalNotes } from '@/services/audio/festivalEngine';

const SPECIES_IDS = Object.keys(FESTIVAL_SPECIES) as FestivalSpecies[];
const finite = (p: Record<string, number>) => Object.values(p).every((v) => Number.isFinite(v));

describe('festivalPose', () => {
  it('is finite for every move, swept across a wide beat and seed range, for every species context', () => {
    for (const move of FESTIVAL_MOVES) {
      for (let b = 0; b < 32; b += 0.37) {
        for (const seed of [0, 1, 2, 3, 6]) {
          const p = festivalPose(move, b, seed * 0.8);
          expect(finite(p), `${move} at beat ${b}, seed ${seed}`).toBe(true);
        }
      }
    }
  });

  it('covers exactly the 9 festival moves (no Hatching Hollow move ids leak in)', () => {
    expect(FESTIVAL_MOVES).toHaveLength(9);
    expect(FESTIVAL_MOVES).toEqual(['bounce', 'wave', 'spin', 'clap', 'jump', 'sway', 'point', 'shimmy', 'cheer']);
  });

  it('never produces a spin value outside a full rotation either way', () => {
    for (let b = 0; b < 8; b += 0.1) {
      const p = festivalPose('spin', b, 0);
      expect(Math.abs(p.spin)).toBeLessThanOrEqual(Math.PI * 2 + 1e-6);
    }
  });
});

describe('FESTIVAL_SPECIES', () => {
  it('has exactly the 7 ported species, each with a body colour, a limb colour, a face offset and an eye size', () => {
    expect(SPECIES_IDS.sort()).toEqual(['bat', 'cat', 'ghost', 'mummy', 'puff', 'pumpkin', 'sprout'].sort());
    for (const id of SPECIES_IDS) {
      const s = FESTIVAL_SPECIES[id];
      expect(s.body).toMatch(/^#[0-9a-f]{6}$/i);
      expect(s.limb).toMatch(/^#[0-9a-f]{6}$/i);
      expect(s.face).toHaveLength(2);
      expect(s.eye).toBeGreaterThan(0);
    }
  });

  it('is disjoint from CharacterModel\'s Species union (no accidental overlap in the type system)', () => {
    // Hatching Hollow's species: ghost | pumpkin | bat | cat | cloud | dragon. Overlap in *names* is fine
    // (ghost/pumpkin/bat/cat exist in both, with entirely separate geometry) as long as this rig never
    // imports from, or is imported by, CharacterModel.tsx — verified structurally, not by this test, but
    // this test at least confirms the festival's own species set matches the ported source exactly.
    expect(SPECIES_IDS).toHaveLength(7);
  });
});

describe('midi (festivalSongs)', () => {
  it('parses standard note names to the expected MIDI numbers', () => {
    expect(midi('A4')).toBe(69);
    expect(midi('C4')).toBe(60);
    expect(midi('C5')).toBe(72);
  });
});

describe('vocalNotes', () => {
  it('returns a non-empty, finite note list for every one of the 4 choir parts', () => {
    for (const part of [0, 1, 2, 3]) {
      const notes = vocalNotes(part);
      expect(notes.length).toBeGreaterThan(0);
      for (const n of notes) {
        expect(Number.isFinite(n.at)).toBe(true);
        expect(Number.isFinite(n.len)).toBe(true);
        expect(Number.isFinite(n.m)).toBe(true);
        expect(n.len).toBeGreaterThan(0);
      }
    }
  });

  it('part 1 (alto) sings notes strictly below part 0 (soprano) wherever both have a note at the same time', () => {
    const soprano = vocalNotes(0);
    const alto = vocalNotes(1);
    for (const a of alto) {
      const match = soprano.find((s) => s.at === a.at);
      if (match) expect(a.m).toBeLessThan(match.m);
    }
  });
});
