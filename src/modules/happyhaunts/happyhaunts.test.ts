import { describe, expect, it } from 'vitest';
import type { HauntCharacter, MoveId, Species } from '@/types';
import { MOVES, MOVE_IDS, TEMPOS } from '@/content/moves';
import { PATTERNS } from '@/content/paints';
import { EGGS } from '@/content/eggs';
import { SPECIES, STARTER_FRIENDS } from '@/content/characters';
import { RANGES, SHAPE_KEYS, DEFAULT_SHAPE, appliesTo, clampValue, describeChange, isDefaultShape, normaliseShape, partLabel, setPattern, setShapeValue } from './sculpt/shape';
import { HOLD_SECONDS, PRESSES_NEEDED, announce, chooseEgg, initialEgg, stageOf, warmHold, warmPress, warmthPercent } from './hatch/egg';
import { REST_POSE, movePose, type Pose } from './dance/moves';
import { addMove, beatSeconds, removeMove, replaceMove, routineSeconds, sampleRoutine, teach } from './dance/routine';
import { announceWear, toggleAccessory, toggleCostume } from './wardrobe/wardrobe';
import { normaliseDance, readExtras, toSavedCharacter, type CharacterDraft } from './data';

const SPECIES_IDS = SPECIES.map((s) => s.id) as Species[];
const finite = (p: Pose) => Object.values(p).every((v) => Number.isFinite(v));

describe('content', () => {
  it('has the reduced scope: 8 moves, 4 paints, 6 eggs, 3 tempos', () => {
    expect(MOVES).toHaveLength(8);
    expect(MOVES.map((m) => m.id)).not.toContain('stomp');
    expect(PATTERNS).toHaveLength(4);
    expect(EGGS).toHaveLength(6);
    expect(EGGS.map((e) => e.species).sort()).toEqual([...SPECIES_IDS].sort());
    expect(TEMPOS.map((t) => t.bpm)).toEqual([70, 96, 120]);
  });

  it('never pulses faster than 3 a second, even at the fastest tempo', () => {
    for (const t of TEMPOS) expect(t.bpm / 60).toBeLessThanOrEqual(3);
  });
});

describe('sculpting rules', () => {
  it('clamps and snaps every setting to its friendly range', () => {
    for (const k of SHAPE_KEYS) {
      const r = RANGES[k];
      expect(clampValue(k, -50)).toBe(r.min);
      expect(clampValue(k, 99)).toBe(r.max);
      expect(clampValue(k, r.def)).toBe(r.def);
      const v = clampValue(k, r.min + 0.0123);
      expect(v).toBeGreaterThanOrEqual(r.min);
      expect(v).toBeLessThanOrEqual(r.max);
      expect(Math.abs((v - r.min) / r.step - Math.round((v - r.min) / r.step))).toBeLessThan(1e-6);
    }
  });

  it('turns rubbish into the defaults and never throws', () => {
    for (const bad of [undefined, null, 5, 'x', [], {}, { height: 'tall' }, { height: NaN, width: Infinity }, { pattern: 'hearts' }, { patternColor: 'red' }]) {
      const s = normaliseShape(bad);
      for (const k of SHAPE_KEYS) {
        expect(s[k]).toBeGreaterThanOrEqual(RANGES[k].min);
        expect(s[k]).toBeLessThanOrEqual(RANGES[k].max);
      }
      expect(PATTERNS.map((p) => p.id)).toContain(s.pattern);
      expect(s.patternColor).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(normaliseShape(undefined)).toEqual(DEFAULT_SHAPE);
  });

  it('does not change what it is given', () => {
    const input = { height: 9, pattern: 'stars' };
    const copy = JSON.parse(JSON.stringify(input));
    normaliseShape(input);
    expect(input).toEqual(copy);
  });

  it('sets values and patterns without mutating, keeping everything in range', () => {
    const a = DEFAULT_SHAPE;
    const b = setShapeValue(a, 'height', 5);
    expect(b.height).toBe(RANGES.height.max);
    expect(a.height).toBe(1);
    expect(setPattern(a, 'stars', '#ff8a1f').pattern).toBe('stars');
    expect(setPattern(a, 'nonsense' as never).pattern).toBe('none');
    expect(setPattern(a, 'spots', 'not a colour').patternColor).toBe(a.patternColor);
  });

  it('knows when a shape is just the default', () => {
    expect(isDefaultShape(DEFAULT_SHAPE)).toBe(true);
    expect(isDefaultShape(setShapeValue(DEFAULT_SHAPE, 'ears', 1.3))).toBe(false);
    expect(isDefaultShape(setPattern(DEFAULT_SHAPE, 'spots'))).toBe(false);
  });

  it('gives each species the right parts and names', () => {
    expect(appliesTo('bat', 'ears')).toBe(true);
    expect(appliesTo('cat', 'ears')).toBe(true);
    expect(appliesTo('ghost', 'ears')).toBe(false);
    for (const sp of SPECIES_IDS) {
      expect(appliesTo(sp, 'height')).toBe(true);
      expect(partLabel(sp, 'tail').length).toBeGreaterThan(0);
    }
    expect(partLabel('ghost', 'tail')).toBe('Wisp');
    expect(partLabel('pumpkin', 'tail')).toBe('Stem');
    expect(describeChange('cat', 'height', 1.1)).toBe('Height, 1.10');
  });
});

describe('the egg', () => {
  const chosen = () => chooseEgg(initialEgg(), 'ghost');

  it('starts with nothing chosen and cannot be warmed until an egg is', () => {
    expect(stageOf(initialEgg())).toBe('choose');
    expect(warmPress(initialEgg()).warmth).toBe(0);
    expect(warmHold(initialEgg(), 1).warmth).toBe(0);
  });

  it('hatches after about 2 seconds of holding', () => {
    let s = chosen();
    const frames = Math.ceil((HOLD_SECONDS / 0.016) + 5);
    for (let i = 0; i < frames; i++) s = warmHold(s, 0.016);
    expect(stageOf(s)).toBe('hatched');
    expect(warmthPercent(s)).toBe(100);
  });

  it('hatches after exactly 6 presses and not before', () => {
    let s = chosen();
    for (let i = 0; i < PRESSES_NEEDED - 1; i++) s = warmPress(s);
    expect(stageOf(s)).not.toBe('hatched');
    s = warmPress(s);
    expect(stageOf(s)).toBe('hatched');
  });

  it('goes through the three crack stages in order', () => {
    let s = chosen();
    const seen: string[] = [stageOf(s)];
    for (let i = 0; i < 6; i++) {
      s = warmPress(s);
      seen.push(stageOf(s));
    }
    expect(seen[0]).toBe('warming');
    expect(seen).toContain('cracked1');
    expect(seen).toContain('cracked2');
    expect(seen[seen.length - 1]).toBe('hatched');
    expect(seen.indexOf('cracked1')).toBeLessThan(seen.indexOf('cracked2'));
  });

  it('only ever warms: it never cools, never goes past 100, and ignores bad time steps', () => {
    let s = chosen();
    let last = 0;
    for (const dt of [0.016, -1, NaN, 5, 0, 0.5, Infinity]) {
      s = warmHold(s, dt);
      expect(s.warmth).toBeGreaterThanOrEqual(last);
      expect(s.warmth).toBeLessThanOrEqual(1);
      last = s.warmth;
    }
  });

  it('a long frame cannot skip a stage', () => {
    const s = warmHold(chosen(), 10);
    expect(s.warmth).toBeLessThanOrEqual(0.1 / HOLD_SECONDS + 1e-9);
  });

  it('choosing another egg starts it cold, and announces plainly', () => {
    const warm = warmPress(chosen());
    expect(chooseEgg(warm, 'bat').warmth).toBe(0);
    expect(announce(initialEgg())).toBe('Choose an egg.');
    expect(announce(warm)).toMatch(/warmed to \d+ percent/);
    expect(announce({ choice: 'x', warmth: 1 })).toMatch(/Hatched/);
  });

  it('works for faraway starter eggs too', () => {
    const key = STARTER_FRIENDS[0].key;
    let s = chooseEgg(initialEgg(), key);
    for (let i = 0; i < PRESSES_NEEDED; i++) s = warmPress(s);
    expect(stageOf(s)).toBe('hatched');
    expect(s.choice).toBe(key);
  });
});

describe('the eight moves', () => {
  it('give finite poses for every species and every phase, even odd ones', () => {
    for (const sp of SPECIES_IDS)
      for (const m of MOVE_IDS)
        for (const ph of [-3, -0.25, 0, 0.1, 0.25, 0.5, 0.75, 0.999, 1, 1.5, 7, NaN, Infinity, -Infinity]) expect(finite(movePose(m, ph, sp))).toBe(true);
  });

  it('start and end near rest so moves join up smoothly', () => {
    for (const m of MOVE_IDS) {
      const a = movePose(m, 0, 'pumpkin');
      const b = movePose(m, 0.9999, 'pumpkin');
      expect(Math.abs(a.y - REST_POSE.y)).toBeLessThan(0.15);
      expect(Math.abs(b.y - REST_POSE.y)).toBeLessThan(0.15);
    }
  });

  it('a spin turns exactly one full circle in one beat on every species', () => {
    for (const sp of SPECIES_IDS) {
      expect(movePose('spin', 0.5, sp).ry).toBeCloseTo(Math.PI, 5);
      expect(movePose('spin', 0.9999, sp).ry).toBeGreaterThan(Math.PI * 1.99);
    }
  });

  it('a hop leaves the ground and comes back', () => {
    expect(movePose('hop', 0.5).y).toBeGreaterThan(0.2);
    expect(movePose('hop', 0).y).toBeCloseTo(0, 5);
  });

  it('a bow leans forward', () => {
    expect(movePose('bow', 0.5).rx).toBeGreaterThan(0.3);
  });

  it('a wave raises the right arm and jazz hands raise both', () => {
    expect(movePose('wave', 0.2).armR).toBeGreaterThan(1.4);
    const j = movePose('jazz', 0.3);
    expect(j.armR).toBeGreaterThan(1.8);
    expect(j.armL).toBeLessThan(-1.8);
  });

  it('are kept modest: nothing tips further than a friendly lean', () => {
    for (const m of MOVE_IDS)
      for (let i = 0; i <= 40; i++) {
        const p = movePose(m, i / 40);
        expect(Math.abs(p.rz)).toBeLessThan(0.4);
        expect(p.rx).toBeLessThan(0.7);
        expect(p.y).toBeLessThan(0.6);
        expect(p.sx).toBeGreaterThan(0.9);
        expect(p.sy).toBeGreaterThan(0.9);
      }
  });

  it('a cloud shows each move more softly than a pumpkin', () => {
    expect(Math.abs(movePose('sway', 0.25, 'cloud').rz)).toBeLessThan(Math.abs(movePose('sway', 0.25, 'pumpkin').rz));
  });
});

describe('teaching and playing a routine', () => {
  const full: MoveId[] = ['hop', 'sway', 'spin', 'wave', 'clap', 'wiggle', 'bow', 'jazz'];

  it('adds up to 8 moves and then stops', () => {
    let m: MoveId[] = [];
    for (let i = 0; i < 12; i++) m = addMove(m, MOVE_IDS[i % 8]);
    expect(m).toHaveLength(8);
    expect(addMove(full, 'hop')).toEqual(full);
    expect(addMove([], 'nonsense' as MoveId)).toEqual([]);
  });

  it('replaces and removes by position, and ignores bad positions', () => {
    expect(replaceMove(['hop', 'spin'], 1, 'wave')).toEqual(['hop', 'wave']);
    expect(replaceMove(['hop'], 5, 'wave')).toEqual(['hop']);
    expect(removeMove(['hop', 'spin', 'wave'], 1)).toEqual(['hop', 'wave']);
    expect(removeMove(['hop'], -1)).toEqual(['hop']);
  });

  it('teach adds to the end, or replaces the chosen lantern', () => {
    expect(teach(['hop'], 'spin', null)).toEqual(['hop', 'spin']);
    expect(teach(['hop', 'wave'], 'spin', 0)).toEqual(['spin', 'wave']);
    expect(teach(full, 'spin', null)).toEqual(full);
  });

  it('does not change the list it is given', () => {
    const a: MoveId[] = ['hop'];
    addMove(a, 'spin');
    removeMove(a, 0);
    replaceMove(a, 0, 'wave');
    expect(a).toEqual(['hop']);
  });

  it('keeps time: a beat at each tempo, and one extra beat for the bow', () => {
    expect(beatSeconds('slow')).toBeCloseTo(60 / 70, 6);
    expect(beatSeconds('medium')).toBeCloseTo(60 / 96, 6);
    expect(beatSeconds('fast')).toBeCloseTo(0.5, 6);
    expect(routineSeconds([], 'fast')).toBe(0);
    expect(routineSeconds(['hop', 'spin'], 'fast')).toBeCloseTo(1.5, 6);
  });

  it('plays each move on its beat, ends with a bow, then rests', () => {
    const moves: MoveId[] = ['hop', 'spin'];
    const bs = beatSeconds('medium');
    expect(sampleRoutine('ghost', moves, 'medium', bs * 0.5).move).toBe('hop');
    expect(sampleRoutine('ghost', moves, 'medium', bs * 1.5).move).toBe('spin');
    const finale = sampleRoutine('ghost', moves, 'medium', bs * 2.5);
    expect(finale.move).toBe('finale');
    expect(finale.pose.rx).toBeGreaterThan(0.3);
    const after = sampleRoutine('ghost', moves, 'medium', bs * 3.5);
    expect(after.finished).toBe(true);
    expect(after.move).toBeNull();
    expect(after.pose).toEqual(REST_POSE);
  });

  it('is harmless with nothing taught, before it starts, or with odd times', () => {
    expect(sampleRoutine('cat', [], 'slow', 1).finished).toBe(true);
    expect(sampleRoutine('cat', ['hop'], 'slow', -1).finished).toBe(false);
    for (const t of [NaN, Infinity, -Infinity, 1e9]) expect(finite(sampleRoutine('dragon', full, 'fast', t).pose)).toBe(true);
  });

  it('has no scoring: any routine, in any order, is a valid routine', () => {
    for (const order of [full, [...full].reverse(), ['bow'], ['hop', 'hop', 'hop']] as MoveId[][]) {
      expect(sampleRoutine('pumpkin', order, 'medium', 0.1).finished).toBe(false);
    }
  });
});

describe('the wardrobe', () => {
  it('puts a costume on, and takes it off when chosen again', () => {
    const o = { costume: 'none', accessory: 'none' };
    const a = toggleCostume(o, 'cape');
    expect(a.costume).toBe('cape');
    expect(toggleCostume(a, 'cape').costume).toBe('none');
    expect(toggleCostume(a, 'scarf').costume).toBe('scarf');
  });

  it('keeps one costume and one accessory at a time, and they do not disturb each other', () => {
    let o = { costume: 'none', accessory: 'none' };
    o = toggleAccessory(toggleCostume(o, 'tutu'), 'crown');
    expect(o).toEqual({ costume: 'tutu', accessory: 'crown' });
    expect(toggleAccessory(o, 'wand').accessory).toBe('wand');
  });

  it('ignores ids it does not know', () => {
    const o = { costume: 'cape', accessory: 'crown' };
    expect(toggleCostume(o, 'jetpack')).toBe(o);
    expect(toggleAccessory(o, 'rocket')).toBe(o);
  });

  it('announces in plain words', () => {
    expect(announceWear('accessory', 'wizard-hat', true)).toBe('Wizard hat on');
    expect(announceWear('costume', 'cape', false)).toBe('Hero cape off');
  });
});

describe('saving and reading friends', () => {
  const base: CharacterDraft = { name: 'Boo', species: 'ghost', personality: 'Cheerful and curious', catchphrase: 'Hi', color: '#ffffff', accent: '#7c4dff', costume: 'none', accessory: 'none', expression: 'happy', animation: 'float' };

  const hasUndefined = (v: unknown): boolean => {
    if (v === undefined) return true;
    if (v && typeof v === 'object') return Object.values(v as Record<string, unknown>).some(hasUndefined);
    return false;
  };

  it('never puts undefined in a saved friend, which Firestore would reject', () => {
    const plain = toSavedCharacter({ ...base, id: undefined, createdAt: undefined, inspiredBy: undefined }, 'ch1', 100);
    expect(hasUndefined(plain)).toBe(false);
    expect('shape' in plain).toBe(false);
    expect('dance' in plain).toBe(false);
    expect('inspiredBy' in plain).toBe(false);
    const rich = toSavedCharacter({ ...base, shape: setShapeValue(DEFAULT_SHAPE, 'height', 1.1), dance: { moves: ['hop'], tempo: 'fast' } }, 'ch2', 100);
    expect(hasUndefined(rich)).toBe(false);
    expect(JSON.parse(JSON.stringify(rich))).toEqual(rich);
  });

  it('leaves out a default shape and an empty default dance, so older-looking friends stay small', () => {
    const s = toSavedCharacter({ ...base, shape: DEFAULT_SHAPE, dance: { moves: [], tempo: 'medium' } }, 'c', 1);
    expect('shape' in s).toBe(false);
    expect('dance' in s).toBe(false);
  });

  it('keeps a chosen tempo even with no moves taught yet', () => {
    expect(toSavedCharacter({ ...base, dance: { moves: [], tempo: 'slow' } }, 'c', 1).dance).toEqual({ moves: [], tempo: 'slow' });
  });

  it('keeps the original creation time on an edit and stamps the update time', () => {
    const s = toSavedCharacter({ ...base, id: 'old', createdAt: 5 }, 'old', 900);
    expect(s.createdAt).toBe(5);
    expect(s.updatedAt).toBe(900);
    expect(s.id).toBe('old');
  });

  it('stays small', () => {
    const rich = toSavedCharacter({ ...base, shape: { ...DEFAULT_SHAPE, height: 1.2, pattern: 'stars' }, dance: { moves: [...MOVE_IDS], tempo: 'fast' } }, 'c', 1);
    const plain = toSavedCharacter(base, 'c', 1);
    expect(JSON.stringify(rich).length - JSON.stringify(plain).length).toBeLessThan(400);
  });

  it('reads an older friend with no shape or dance as defaults', () => {
    const old: Partial<HauntCharacter> = { id: 'x', name: 'Old', species: 'cat' };
    const { shape, dance } = readExtras(old);
    expect(shape).toEqual(DEFAULT_SHAPE);
    expect(dance).toEqual({ moves: [], tempo: 'medium' });
    expect(readExtras(null).shape).toEqual(DEFAULT_SHAPE);
  });

  it('survives damaged saved data', () => {
    const bad = { shape: { height: 'huge', pattern: 7 }, dance: { moves: ['hop', 'moonwalk', 5, 'spin'], tempo: 'ludicrous' } } as unknown as Partial<HauntCharacter>;
    const { shape, dance } = readExtras(bad);
    expect(shape.height).toBe(1);
    expect(shape.pattern).toBe('none');
    expect(dance).toEqual({ moves: ['hop', 'spin'], tempo: 'medium' });
    expect(normaliseDance({ moves: new Array(20).fill('hop') }).moves).toHaveLength(8);
  });

  it('round trips every starter friend unchanged', () => {
    for (const s of STARTER_FRIENDS) {
      const { key: _k, story: _s, ...rest } = s;
      void _k; void _s;
      const saved = toSavedCharacter(rest, 'id', 1);
      expect(saved.name).toBe(s.name);
      expect(saved.species).toBe(s.species);
      expect(hasUndefined(saved)).toBe(false);
    }
  });
});
