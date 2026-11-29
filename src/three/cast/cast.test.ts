import { describe, expect, it } from 'vitest';
import { ANIMATED_LIMIT, SPECIES_SPEED, animatedLimit, buildCast, fromCharacter, fromFamilyMember } from './cast';
import { SPECIES, STARTER_FRIENDS } from '@/content/characters';
import type { Family, HauntCharacter } from '@/types';

const ch = (over: Partial<HauntCharacter> = {}): HauntCharacter => ({
  id: 'c1', name: 'Pip', species: 'pumpkin', personality: 'Cheerful', catchphrase: 'Hi', color: '#ff8a1f', accent: '#2fbf8f',
  costume: 'cape', accessory: 'crown', expression: 'excited', animation: 'bounce', createdAt: 1, updatedAt: 1, ...over,
});
const fam = (members: Family['members']): Family => ({ id: 'f1', name: 'Fam', motto: '', homeStyle: 'cottage', homeColor: '#fff', homeLocation: 'x', members, activitiesDone: [], createdAt: 1, updatedAt: 1 });

describe('cast: normalising characters', () => {
  it('keeps a complete character as it is', () => {
    const m = fromCharacter(ch());
    expect(m).toMatchObject({ id: 'c1', source: 'character', name: 'Pip', species: 'pumpkin', color: '#ff8a1f', costume: 'cape', accessory: 'crown', expression: 'excited', animation: 'bounce' });
  });

  it('fills every missing field with a safe default', () => {
    const m = fromCharacter({});
    expect(m).toMatchObject({ id: 'character', name: 'Friend', species: 'ghost', color: '#ffffff', costume: 'none', accessory: 'none', expression: 'happy', animation: 'float' });
  });

  it('replaces unknown or corrupt values instead of passing them to the scene', () => {
    const m = fromCharacter({ species: 'banana' as never, expression: 42 as never, animation: 'moonwalk' as never, name: '   ', color: '' });
    expect(m.species).toBe('ghost');
    expect(m.expression).toBe('happy');
    expect(m.animation).toBe('float');
    expect(m.name).toBe('Friend');
    expect(m.color).toBe('#ffffff');
  });

  it('never changes its input', () => {
    const input = Object.freeze(ch());
    expect(() => fromCharacter(input)).not.toThrow();
  });
});

describe('cast: family members', () => {
  it('uses the member data and gives each role its own accent and behaviour', () => {
    const pet = fromFamilyMember({ id: 'm1', name: 'Bean', role: 'pet', species: 'cat', color: '#ffd9a8' });
    expect(pet).toMatchObject({ source: 'family', species: 'cat', color: '#ffd9a8', animation: 'bounce', accent: '#4aa8ff' });
    expect(fromFamilyMember({ role: 'grandparent' }).animation).toBe('wave');
    expect(fromFamilyMember({ role: 'sibling' }).animation).toBe('dance');
    expect(fromFamilyMember({ role: 'nonsense' as never }).accent).toBe('#2fbf8f'); // unknown role is treated as a friend
  });

  it('borrows the look of a linked character but keeps the member name', () => {
    const m = fromFamilyMember({ id: 'm1', name: 'Granny', role: 'grandparent', characterId: 'c1' }, ch());
    expect(m).toMatchObject({ id: 'm1', name: 'Granny', species: 'pumpkin', accessory: 'crown', characterId: 'c1', source: 'family' });
  });
});

describe('cast: building the whole cast', () => {
  const members: Family['members'] = [
    { id: 'm1', name: 'Papa', role: 'parent', trait: 't', color: '#ff8a1f', species: 'pumpkin' },
    { id: 'm2', name: 'Granny', role: 'grandparent', trait: 't', color: '#b9a4ff', species: 'ghost', characterId: 'c1' },
  ];

  it('lists characters first, then family members', () => {
    const cast = buildCast([ch(), ch({ id: 'c2', name: 'Boo' })], [fam(members)], { dedupeLinked: false });
    expect(cast.map((c) => c.id)).toEqual(['c1', 'c2', 'm1', 'm2']);
    expect(cast.map((c) => c.source)).toEqual(['character', 'character', 'family', 'family']);
  });

  it('lists a linked family member once by default, because it is the same friend', () => {
    const cast = buildCast([ch()], [fam(members)]);
    expect(cast.map((c) => c.id)).toEqual(['c1', 'm1']);
  });

  it('uses the member own look when the linked character no longer exists', () => {
    const cast = buildCast([], [fam(members)]);
    const granny = cast.find((c) => c.id === 'm2');
    expect(granny?.species).toBe('ghost');
    expect(granny?.color).toBe('#b9a4ff');
  });

  it('falls back to the starter friends when the explorer has nobody, so a scene is never empty', () => {
    const cast = buildCast([], []);
    expect(cast).toHaveLength(STARTER_FRIENDS.length);
    expect(cast.every((c) => c.source === 'starter' && c.id.startsWith('starter:'))).toBe(true);
    expect(new Set(cast.map((c) => c.id)).size).toBe(cast.length);
    expect(buildCast([], [], { includeStarters: false })).toEqual([]);
    expect(buildCast([ch()], [], { includeStarters: true }).every((c) => c.source !== 'starter')).toBe(true);
  });

  it('applies the limit, and the preferred ids come first (unknown ids are ignored)', () => {
    const cs = [ch({ id: 'a' }), ch({ id: 'b' }), ch({ id: 'c' }), ch({ id: 'd' })];
    expect(buildCast(cs, [], { limit: 2 }).map((c) => c.id)).toEqual(['a', 'b']);
    expect(buildCast(cs, [], { prefer: ['c', 'nope', 'a'] }).map((c) => c.id)).toEqual(['c', 'a', 'b', 'd']);
    expect(buildCast(cs, [], { prefer: ['d'], limit: 1 }).map((c) => c.id)).toEqual(['d']);
    expect(buildCast(cs, [], { limit: 0 })).toEqual([]);
    expect(buildCast(cs, [], { limit: -3 })).toEqual([]);
  });

  it('gives unique ids even when saved records have none', () => {
    const cast = buildCast([{}, {}, {}], [fam([{ name: 'x' } as never, { name: 'y' } as never])]);
    expect(new Set(cast.map((c) => c.id)).size).toBe(cast.length);
  });

  it('is deterministic and does not change its inputs', () => {
    const cs = Object.freeze([Object.freeze(ch())]);
    const fs = Object.freeze([Object.freeze(fam(members))]);
    expect(buildCast(cs, fs)).toEqual(buildCast(cs, fs));
  });

  it('copes with saved data that has no members array', () => {
    expect(() => buildCast([], [{ id: 'f' } as never])).not.toThrow();
  });
});

describe('cast: limits and speeds', () => {
  it('limits fully animated characters by tier', () => {
    expect(animatedLimit('high')).toBe(6);
    expect(animatedLimit('medium')).toBe(4);
    expect(animatedLimit('low')).toBe(2);
    expect(ANIMATED_LIMIT.high).toBeGreaterThan(ANIMATED_LIMIT.medium);
    expect(ANIMATED_LIMIT.medium).toBeGreaterThan(ANIMATED_LIMIT.low);
  });

  it('has a sensible walking speed for every species', () => {
    for (const s of SPECIES) {
      expect(SPECIES_SPEED[s.id]).toBeGreaterThan(0.5);
      expect(SPECIES_SPEED[s.id]).toBeLessThan(2);
    }
  });
});
