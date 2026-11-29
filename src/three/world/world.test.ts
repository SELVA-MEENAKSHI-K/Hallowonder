import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { chapterIndex, clamp01, evenChapters, locate, locateInto, scrollTarget, smootherstep, type Segment } from './chapters';
import { Rail, type RailKey } from './rail';
import { clampDt, damp, dampAngle, wrapAngle } from './damp';

describe('chapters', () => {
  const ats = [0, 0.25, 0.5, 1];

  it('locates the segment and the local position', () => {
    expect(locate(0, ats)).toEqual({ i: 0, t: 0 });
    expect(locate(0.125, ats)).toEqual({ i: 0, t: 0.5 });
    expect(locate(0.25, ats)).toEqual({ i: 0, t: 1 });
    expect(locate(0.26, ats).i).toBe(1);
    expect(locate(0.75, ats)).toEqual({ i: 2, t: 0.5 });
    expect(locate(1, ats)).toEqual({ i: 2, t: 1 });
  });

  it('clamps progress outside the range and treats NaN as the start', () => {
    expect(locate(-3, ats)).toEqual({ i: 0, t: 0 });
    expect(locate(9, ats)).toEqual({ i: 2, t: 1 });
    expect(locate(Number.NaN, ats)).toEqual({ i: 0, t: 0 });
  });

  it('handles fewer than two chapters and chapters at the same position', () => {
    expect(locate(0.5, [0])).toEqual({ i: 0, t: 0 });
    expect(locate(0.5, [])).toEqual({ i: 0, t: 0 });
    const dup = [0, 0.5, 0.5, 1];
    expect(locate(0.5, dup)).toEqual({ i: 0, t: 1 }); // exactly on the chapter: the end of the previous segment
    expect(locate(0.75, dup)).toEqual({ i: 2, t: 0.5 }); // the zero-length middle segment is skipped, never divided by zero
  });

  it('locateInto writes into the object it is given and returns it (no allocation in the render loop)', () => {
    const out: Segment = { i: -1, t: -1 };
    const r = locateInto(0.75, ats, out);
    expect(r).toBe(out);
    expect(out).toEqual({ i: 2, t: 0.5 });
    for (let k = 0; k < 1000; k++) expect(locateInto(k / 999, ats, out)).toBe(out);
  });

  it('finds the nearest chapter, with ties going to the earlier one', () => {
    expect(chapterIndex(0.1, ats)).toBe(0);
    expect(chapterIndex(0.2, ats)).toBe(1);
    expect(chapterIndex(0.9, ats)).toBe(3);
    expect(chapterIndex(0.125, ats)).toBe(0);
  });

  it('eases with zero speed at both ends and stays monotonic', () => {
    expect(smootherstep(0)).toBe(0);
    expect(smootherstep(1)).toBe(1);
    expect(smootherstep(0.5)).toBeCloseTo(0.5, 9);
    expect(smootherstep(0.01)).toBeLessThan(0.0001);
    expect(smootherstep(-5)).toBe(0);
    expect(smootherstep(5)).toBe(1);
    let prev = -1;
    for (let k = 0; k <= 100; k++) {
      const v = smootherstep(k / 100);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });

  it('clamps to 0..1', () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
    expect(clamp01(0.3)).toBe(0.3);
  });

  it('spaces chapters evenly from 0 to 1 and keeps ids and labels', () => {
    const c = evenChapters([{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }]);
    expect(c.map((x) => x.at)).toEqual([0, 0.5, 1]);
    expect(c.map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(evenChapters([{ id: 'only', label: 'Only' }])[0].at).toBe(0);
    expect(evenChapters([])).toEqual([]);
  });

  it('computes the scroll target for a progress value', () => {
    // track starts 100px below the viewport top, is 2000px tall, stage is 700px tall, sticky at 60px, scrolled 0
    expect(scrollTarget(0, 100, 2000, 700, 60, 0)).toBe(40);
    expect(scrollTarget(1, 100, 2000, 700, 60, 0)).toBe(40 + 1300);
    expect(scrollTarget(0.5, 100, 2000, 700, 60, 50)).toBe(100 + 50 - 60 + 650);
    expect(scrollTarget(2, 100, 2000, 700, 60, 0)).toBe(40 + 1300);
    expect(scrollTarget(0.5, 0, 500, 700, 0, 0)).toBe(0.5); // a track shorter than the stage never divides by zero
  });
});

describe('Rail', () => {
  const V = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
  const keys: RailKey[] = [
    { at: 0, pos: V(0, 5, 20), look: V(0, 1, 0), fov: 50 },
    { at: 0.5, pos: V(4, 3, 8), look: V(2, 2, -4), fov: 40 },
    { at: 1, pos: V(0, 2, -10), look: V(0, 3, -30), fov: 60 },
  ];
  const rail = new Rail(keys);
  const p = new THREE.Vector3();
  const l = new THREE.Vector3();

  it('passes through each keyframe with its field of view', () => {
    keys.forEach((k) => {
      const fov = rail.sample(k.at, p, l);
      expect(p.distanceTo(new THREE.Vector3(...k.pos))).toBeLessThan(1e-6);
      expect(l.distanceTo(new THREE.Vector3(...k.look))).toBeLessThan(1e-6);
      expect(fov).toBeCloseTo(k.fov as number, 6);
    });
  });

  it('writes into the vectors it is given', () => {
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    rail.sample(0.3, a, b);
    expect(Number.isFinite(a.x + b.x)).toBe(true);
    expect(a.equals(b)).toBe(false);
  });

  it('stays finite between keyframes and clamps outside the range', () => {
    for (let t = -0.2; t <= 1.2; t += 0.05) {
      rail.sample(t, p, l);
      expect(Number.isFinite(p.x + p.y + p.z + l.x + l.y + l.z)).toBe(true);
    }
    rail.sample(-5, p, l);
    expect(p.distanceTo(new THREE.Vector3(...keys[0].pos))).toBeLessThan(1e-6);
    rail.sample(5, p, l);
    expect(p.distanceTo(new THREE.Vector3(...keys[2].pos))).toBeLessThan(1e-6);
  });

  it('moves in small steps for small scroll steps (no jumps) and slows to a stop on each chapter', () => {
    const prev = new THREE.Vector3();
    rail.sample(0, prev, l);
    let biggest = 0;
    for (let k = 1; k <= 1000; k++) {
      rail.sample(k / 1000, p, l);
      biggest = Math.max(biggest, p.distanceTo(prev));
      prev.copy(p);
    }
    expect(biggest).toBeLessThan(0.5); // the whole path is about 30 units long
    const near = new THREE.Vector3();
    rail.sample(0.5 - 0.0005, near, l);
    rail.sample(0.5, p, l);
    const step = near.distanceTo(p);
    rail.sample(0.25, near, l);
    rail.sample(0.2505, prev, l);
    expect(step).toBeLessThan(near.distanceTo(prev)); // slower arriving at a chapter than mid-segment
  });

  it('works with a single keyframe', () => {
    const one = new Rail([keys[0]]);
    one.sample(0.5, p, l);
    expect(p.distanceTo(new THREE.Vector3(...keys[0].pos))).toBeLessThan(1e-6);
  });

  it('uses the base field of view when a key has none', () => {
    const r = new Rail([{ at: 0, pos: V(0, 0, 5), look: V(0, 0, 0) }, { at: 1, pos: V(0, 0, 1), look: V(0, 0, 0) }], 44);
    expect(r.sample(0, p, l)).toBe(44);
    expect(r.sample(1, p, l)).toBe(44);
  });

  it('rejects an empty or unordered key list', () => {
    expect(() => new Rail([])).toThrow();
    expect(() => new Rail([{ at: 1, pos: V(0, 0, 0), look: V(0, 0, 1) }, { at: 0, pos: V(1, 0, 0), look: V(0, 0, 1) }])).toThrow(/ascending/);
  });
});

describe('damp', () => {
  it('moves towards the target without overshooting', () => {
    let v = 0;
    for (let k = 0; k < 200; k++) {
      v = damp(v, 10, 5, 1 / 60);
      expect(v).toBeLessThanOrEqual(10);
    }
    expect(v).toBeCloseTo(10, 3);
  });

  it('is frame-rate independent: two half steps equal one whole step', () => {
    const whole = damp(0, 1, 4.5, 0.032);
    const halves = damp(damp(0, 1, 4.5, 0.016), 1, 4.5, 0.016);
    expect(halves).toBeCloseTo(whole, 12);
  });

  it('does nothing for a zero or negative time step or rate', () => {
    expect(damp(3, 9, 5, 0)).toBe(3);
    expect(damp(3, 9, 5, -1)).toBe(3);
    expect(damp(3, 9, 0, 1)).toBe(3);
  });

  it('wraps angles into -PI..PI', () => {
    expect(wrapAngle(0)).toBeCloseTo(0, 12);
    expect(wrapAngle(3 * Math.PI)).toBeCloseTo(-Math.PI, 9);
    expect(wrapAngle(-3 * Math.PI)).toBeCloseTo(-Math.PI, 9);
    expect(wrapAngle(2 * Math.PI + 0.5)).toBeCloseTo(0.5, 9);
    expect(wrapAngle(-2 * Math.PI - 0.5)).toBeCloseTo(-0.5, 9);
  });

  it('turns the short way round an angle', () => {
    // from just below +PI to just above -PI is a tiny turn the long way would make huge
    const a = dampAngle(Math.PI - 0.1, -Math.PI + 0.1, 5, 1 / 60);
    expect(a).toBeGreaterThan(Math.PI - 0.1); // moved forward, through +PI
    expect(dampAngle(1, 1, 5, 1)).toBe(1);
    expect(dampAngle(1, 2, 0, 1)).toBe(1);
    expect(dampAngle(1, 2, 5, 0)).toBe(1);
    let v = 0;
    for (let k = 0; k < 300; k++) v = dampAngle(v, 2.5, 8, 1 / 60);
    expect(v).toBeCloseTo(2.5, 3);
  });

  it('clamps a frame time to 0..50 ms', () => {
    expect(clampDt(-1)).toBe(0);
    expect(clampDt(0.016)).toBe(0.016);
    expect(clampDt(5)).toBe(0.05);
  });
});
