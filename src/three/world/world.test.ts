import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { chapterIndex, evenChapters, locate, railParam, scrollTarget, smootherstep } from './chapters';
import { Rail } from './rail';

describe('chapters', () => {
  const ats = [0, 0.25, 0.5, 1];

  it('locates the segment and the local position', () => {
    expect(locate(0, ats)).toEqual({ i: 0, t: 0 });
    expect(locate(0.125, ats)).toEqual({ i: 0, t: 0.5 });
    expect(locate(0.25, ats).i).toBe(0);
    expect(locate(0.75, ats)).toEqual({ i: 2, t: 0.5 });
    expect(locate(1, ats)).toEqual({ i: 2, t: 1 });
  });

  it('clamps progress outside 0..1', () => {
    expect(locate(-3, ats)).toEqual({ i: 0, t: 0 });
    expect(locate(9, ats)).toEqual({ i: 2, t: 1 });
  });

  it('finds the nearest chapter', () => {
    expect(chapterIndex(0.1, ats)).toBe(0);
    expect(chapterIndex(0.2, ats)).toBe(1);
    expect(chapterIndex(0.9, ats)).toBe(3);
  });

  it('eases with zero speed at both ends', () => {
    expect(smootherstep(0)).toBe(0);
    expect(smootherstep(1)).toBe(1);
    expect(smootherstep(0.5)).toBeCloseTo(0.5, 6);
    expect(smootherstep(0.01)).toBeLessThan(0.0001);
  });

  it('rail parameter hits every control point exactly at its chapter', () => {
    ats.forEach((a, i) => expect(railParam(a, ats)).toBeCloseTo(i / (ats.length - 1), 9));
  });

  it('spaces chapters evenly from 0 to 1', () => {
    const c = evenChapters([{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }]);
    expect(c.map((x) => x.at)).toEqual([0, 0.5, 1]);
  });

  it('computes the scroll target for a progress value', () => {
    // track starts 100px below the viewport top, is 2000px tall, stage is 700px tall, sticky at 60px, scrolled 0
    expect(scrollTarget(0, 100, 2000, 700, 60, 0)).toBe(40);
    expect(scrollTarget(1, 100, 2000, 700, 60, 0)).toBe(40 + 1300);
    expect(scrollTarget(0.5, 100, 2000, 700, 60, 50)).toBe(100 + 50 - 60 + 650);
  });
});

describe('Rail', () => {
  const keys = [
    { at: 0, pos: [0, 5, 20] as [number, number, number], look: [0, 1, 0] as [number, number, number], fov: 50 },
    { at: 0.5, pos: [4, 3, 8] as [number, number, number], look: [2, 2, -4] as [number, number, number], fov: 40 },
    { at: 1, pos: [0, 2, -10] as [number, number, number], look: [0, 3, -30] as [number, number, number], fov: 60 },
  ];
  const rail = new Rail(keys);
  const p = new THREE.Vector3();
  const l = new THREE.Vector3();

  it('passes through each keyframe', () => {
    keys.forEach((k) => {
      const fov = rail.sample(k.at, p, l);
      expect(p.distanceTo(new THREE.Vector3(...k.pos))).toBeLessThan(1e-6);
      expect(l.distanceTo(new THREE.Vector3(...k.look))).toBeLessThan(1e-6);
      expect(fov).toBeCloseTo(k.fov, 6);
    });
  });

  it('stays finite between keyframes and clamps outside the range', () => {
    for (let t = -0.2; t <= 1.2; t += 0.05) {
      rail.sample(t, p, l);
      expect(Number.isFinite(p.x + p.y + p.z + l.x + l.y + l.z)).toBe(true);
    }
    rail.sample(-5, p, l);
    expect(p.distanceTo(new THREE.Vector3(...keys[0].pos))).toBeLessThan(1e-6);
  });

  it('works with a single keyframe', () => {
    const one = new Rail([keys[0]]);
    one.sample(0.5, p, l);
    expect(p.distanceTo(new THREE.Vector3(...keys[0].pos))).toBeLessThan(1e-6);
  });
});
