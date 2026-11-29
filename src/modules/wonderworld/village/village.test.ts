import { describe, expect, it, vi } from 'vitest';
import { pathX } from '@/lib/terrain';
import { blendAtmo, compileAtmo, makeAtmoState } from '@/three/world/atmosphere';
import { Rail } from '@/three/world/rail';
import { GATE_COUNT, gatePose, roadDistance, SIGNPOST, SQUARE, villageGround, villageLayout, villageRailKeys } from './villageLayout';
import { VILLAGE_ATMO } from './villageAtmosphere';
import { EMPTY_COUNTS, GATEWAYS, plaqueText, villageChapters } from './gatewayData';
import { CALM_FADE_MS, createEnterController, FLIGHT_MS } from './enterController';

const ats = Array.from({ length: 8 }, (_, i) => i / 7);

describe('landmark placement', () => {
  it('has seven landmarks that alternate sides and are evenly spaced down the road', () => {
    const poses = Array.from({ length: GATE_COUNT }, (_, i) => gatePose(i));
    expect(poses).toHaveLength(7);
    poses.forEach((p, i) => {
      expect(p.side).toBe(i % 2 === 0 ? -1 : 1);
      expect(Number.isFinite(p.x + p.y + p.z + p.yaw)).toBe(true);
      expect(Math.abs(p.x - pathX(p.z))).toBeCloseTo(5.4, 5);
      if (i > 0) expect(poses[i - 1].z - p.z).toBeCloseTo(7.5, 5);
    });
  });

  it('turns each landmark to face the road', () => {
    for (let i = 0; i < GATE_COUNT; i++) {
      const g = gatePose(i);
      // the front direction of a landmark is (sin yaw, cos yaw); it must point from the landmark towards the road
      expect(Math.sin(g.yaw) * g.side).toBeLessThan(0);
    }
  });

  it('keeps the ground calm and walkable along the road', () => {
    for (let z = 26; z > -52; z -= 2) {
      const c = villageGround(pathX(z), z);
      expect(Number.isFinite(c)).toBe(true);
      for (const d of [-1.8, 1.8]) expect(Math.abs(villageGround(pathX(z) + d, z) - c)).toBeLessThan(0.45);
    }
  });

  it('puts hills at the sides and far end so the village sits in a bowl', () => {
    expect(villageGround(pathX(-10) + 30, -10)).toBeGreaterThan(villageGround(pathX(-10), -10) + 1.5);
    expect(villageGround(0, -85)).toBeGreaterThan(villageGround(0, -20) + 2);
  });
});

describe('village dressing', () => {
  const full = villageLayout(1);

  it('is deterministic', () => {
    expect(villageLayout(1)).toEqual(full);
  });

  it('scales with the device tier and never drops to nothing', () => {
    const low = villageLayout(0.45);
    expect(low.trees.length).toBeLessThan(full.trees.length);
    expect(low.cottages.length).toBeGreaterThanOrEqual(6);
    expect(full.trees.length).toBeGreaterThan(40);
    expect(full.lamps.length).toBeGreaterThan(16);
  });

  it('keeps solid props off the road, away from the landmarks and out of the square', () => {
    const gates = Array.from({ length: GATE_COUNT }, (_, i) => gatePose(i));
    for (const c of full.cottages) {
      expect(roadDistance(c.x, c.z)).toBeGreaterThanOrEqual(9);
      gates.forEach((g) => expect(Math.hypot(g.x - c.x, g.z - c.z)).toBeGreaterThan(8));
    }
    for (const t of full.trees) {
      expect(roadDistance(t.x, t.z)).toBeGreaterThanOrEqual(6.5);
      gates.forEach((g) => expect(Math.hypot(g.x - t.x, g.z - t.z)).toBeGreaterThan(5.5));
      expect(Math.hypot(t.x - SQUARE.x, t.z - SQUARE.z)).toBeGreaterThan(SQUARE.r);
    }
    for (const f of full.flowers) expect(roadDistance(f.x, f.z)).toBeGreaterThanOrEqual(2);
  });

  it('places the signpost beside the arrival square', () => {
    expect(Math.hypot(SIGNPOST.x - SQUARE.x, SIGNPOST.z - SQUARE.z)).toBeLessThan(10);
  });
});

describe('camera path', () => {
  const keys = villageRailKeys(ats);

  it('has eight finite keyframes at the eight chapters', () => {
    expect(keys).toHaveLength(8);
    keys.forEach((k, i) => {
      expect(k.at).toBeCloseTo(i / 7, 8);
      expect([...k.pos, ...k.look, k.fov ?? 50].every(Number.isFinite)).toBe(true);
    });
  });

  it('walks down the road and looks at each landmark in turn', () => {
    for (let i = 1; i < keys.length; i++) expect(keys[i].pos[2]).toBeLessThan(keys[i - 1].pos[2]);
    for (let i = 0; i < GATE_COUNT; i++) {
      const g = gatePose(i);
      const k = keys[i + 1];
      expect(Math.hypot(k.look[0] - g.x, k.look[2] - g.z)).toBeLessThan(1);
      expect(Math.hypot(k.pos[0] - pathX(k.pos[2]), 0)).toBeLessThan(1.2); // standing on the road
    }
  });

  it('builds a rail the foundation camera can follow', () => {
    expect(() => new Rail(keys)).not.toThrow();
  });
});

describe('sky from sunset to night', () => {
  it('has eight keys in ascending order', () => {
    expect(VILLAGE_ATMO).toHaveLength(8);
    VILLAGE_ATMO.forEach((k, i) => i > 0 && expect(k.at).toBeGreaterThan(VILLAGE_ATMO[i - 1].at));
    expect(VILLAGE_ATMO[0].at).toBe(0);
    expect(VILLAGE_ATMO[7].at).toBe(1);
  });

  it('gets darker and starrier along the road', () => {
    const c = compileAtmo(VILLAGE_ATMO);
    const s = makeAtmoState();
    const bright = (p: number) => {
      const o = blendAtmo(c, p, s);
      return o.skyTop[0] + o.skyTop[1] + o.skyTop[2] + o.skyMid[0] + o.skyMid[1] + o.skyMid[2] + o.skyBottom[0] + o.skyBottom[1] + o.skyBottom[2];
    };
    const stars = (p: number) => blendAtmo(c, p, s).stars;
    expect(bright(0)).toBeGreaterThan(bright(0.5));
    expect(bright(0.5)).toBeGreaterThan(bright(1));
    for (let i = 1; i < 8; i++) expect(VILLAGE_ATMO[i].stars).toBeGreaterThanOrEqual(VILLAGE_ATMO[i - 1].stars);
    expect(stars(1)).toBeGreaterThan(stars(0) + 0.8);
  });

  it('changes visibly between every pair of neighbouring chapters', () => {
    const c = compileAtmo(VILLAGE_ATMO);
    const s = makeAtmoState();
    const sky = (p: number) => {
      const o = blendAtmo(c, p, s);
      return [...o.skyTop, ...o.skyMid, ...o.skyBottom];
    };
    for (let i = 1; i < 8; i++) {
      const a = sky(ats[i - 1]);
      const b = sky(ats[i]);
      const diff = a.reduce((sum, v, k) => sum + Math.abs(v - b[k]), 0);
      expect(diff).toBeGreaterThan(0.2);
    }
  });
});

describe('landmark data and plaques', () => {
  it('lists the seven modules in road order with chapters 1 to 7', () => {
    expect(GATEWAYS.map((g) => g.id)).toEqual(['happyhaunts', 'families', 'dreamland', 'kindness', 'studio', 'memory', 'wonderfest']);
    expect(GATEWAYS.map((g) => g.chapter)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('builds eight chapters starting with the arrival', () => {
    const ch = villageChapters('en');
    expect(ch).toHaveLength(8);
    expect(ch[0].label).toBe('Arrival');
    expect(ch[6].label).toBe('Memory Garden');
  });

  it('writes plaque lines for zero, one and many', () => {
    const c = { characters: 1, families: 3, creations: 0, memories: 12, kindness: 1, places: 0 };
    expect(plaqueText('happyhaunts', c)).toBe('1 friend made');
    expect(plaqueText('families', c)).toBe('3 families');
    expect(plaqueText('studio', c)).toBe('No creations yet. Make one!');
    expect(plaqueText('memory', c)).toBe('12 memories');
    expect(plaqueText('kindness', c)).toBe('1 kind lantern');
    expect(plaqueText('dreamland', c)).toBe('No places visited yet. Explore!');
    expect(plaqueText('wonderfest', c)).toBe('Join the festival');
  });

  it('never uses wording that sounds like a shortfall or a target, for any count', () => {
    const bad = /\b(only|missing|behind|left|more|goal|target|score|rank|fail)\b|\d+\s*(of|\/)\s*\d+/i;
    for (const g of GATEWAYS) {
      for (const n of [0, 1, 2, 9, 120]) {
        const t = plaqueText(g.id, { ...EMPTY_COUNTS, characters: n, families: n, creations: n, memories: n, kindness: n, places: n });
        expect(t.length).toBeGreaterThan(0);
        expect(t).not.toMatch(bad);
      }
    }
  });

  it('treats bad numbers safely', () => {
    expect(plaqueText('families', { ...EMPTY_COUNTS, families: -4 })).toBe('No families yet. Start one!');
    expect(plaqueText('families', { ...EMPTY_COUNTS, families: 2.9 })).toBe('2 families');
    expect(plaqueText('nope', EMPTY_COUNTS)).toBe('');
  });
});

describe('enter controller', () => {
  const fake = () => {
    vi.useFakeTimers();
    const navigate = vi.fn();
    const onStart = vi.fn();
    return { navigate, onStart };
  };

  it('starts the flight at once and opens the module after the flight time, once', () => {
    const { navigate, onStart } = fake();
    const e = createEnterController({ calm: false, navigate, onStart });
    expect(e.start('/memory')).toBe(true);
    expect(onStart).toHaveBeenCalledWith('/memory', false);
    vi.advanceTimersByTime(FLIGHT_MS - 1);
    expect(navigate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/memory');
    expect(e.start('/studio')).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(navigate).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('uses a short fade, not a flight, in calm mode', () => {
    const { navigate, onStart } = fake();
    const e = createEnterController({ calm: true, navigate, onStart });
    e.start('/kindness');
    expect(onStart).toHaveBeenCalledWith('/kindness', true);
    vi.advanceTimersByTime(CALM_FADE_MS + 1);
    expect(navigate).toHaveBeenCalledWith('/kindness');
    vi.useRealTimers();
  });

  it('does not navigate after it is cancelled (for example when the page unmounts)', () => {
    const { navigate, onStart } = fake();
    const e = createEnterController({ calm: false, navigate, onStart });
    e.start('/families');
    e.cancel();
    vi.advanceTimersByTime(5000);
    expect(navigate).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
