import { describe, expect, it } from 'vitest';
import { blendAtmo, compileAtmo, hexToRgb, makeAtmoState, type AtmoKey } from './atmosphere';

const key = (at: number, c: string, n: number): AtmoKey => ({
  at,
  skyTop: c, skyMid: c, skyBottom: c, fog: c, fogNear: 10 * n, fogFar: 100 * n,
  hemiSky: c, hemiGround: c, hemiI: n, key: c, keyI: 2 * n, keyPos: [n, 2 * n, 3 * n],
  stars: n === 1 ? 0 : 1,
  sun: { pos: [10 * n, 0, 0], color: c, scale: n, opacity: n === 1 ? 0.5 : 1 },
});

const KEYS = [key(0, '#000000', 1), key(0.5, '#ffffff', 2), key(1, '#ff0000', 3)];

describe('atmosphere', () => {
  const c = compileAtmo(KEYS);

  it('parses hex colours and rejects bad ones', () => {
    expect(hexToRgb('#ff0000')).toEqual([1, 0, 0]);
    expect(hexToRgb('#000000')).toEqual([0, 0, 0]);
    expect(hexToRgb('#7f7f7f')[0]).toBeCloseTo(127 / 255, 9);
    expect(() => hexToRgb('red')).toThrow(/Invalid colour/);
    expect(() => hexToRgb('#fff')).toThrow();
  });

  it('equals each key exactly at its position', () => {
    const out = makeAtmoState();
    blendAtmo(c, 0, out);
    expect(out.skyTop).toEqual([0, 0, 0]);
    expect(out.fogNear).toBe(10);
    expect(out.hemiI).toBe(1);
    expect(out.keyPos).toEqual([1, 2, 3]);
    blendAtmo(c, 0.5, out);
    expect(out.skyTop).toEqual([1, 1, 1]);
    expect(out.fogFar).toBe(200);
    expect(out.stars).toBe(1);
    blendAtmo(c, 1, out);
    expect(out.skyTop).toEqual([1, 0, 0]);
    expect(out.sunScale).toBe(3);
    expect(out.sunPos).toEqual([30, 0, 0]);
  });

  it('is halfway between two keys at the middle of a segment (same easing as the camera)', () => {
    const out = makeAtmoState();
    blendAtmo(c, 0.25, out);
    expect(out.skyTop[0]).toBeCloseTo(0.5, 9);
    expect(out.fogNear).toBeCloseTo(15, 9);
    expect(out.keyI).toBeCloseTo(3, 9);
    expect(out.sunOpacity).toBeCloseTo(0.75, 9);
  });

  it('eases: it changes slowly just after a key and never overshoots', () => {
    const out = makeAtmoState();
    blendAtmo(c, 0.005, out);
    expect(out.skyTop[0]).toBeLessThan(0.001);
    for (let k = 0; k <= 200; k++) {
      blendAtmo(c, k / 200, out);
      expect(out.fogNear).toBeGreaterThanOrEqual(10);
      expect(out.fogNear).toBeLessThanOrEqual(30);
      for (const ch of out.skyTop) {
        expect(ch).toBeGreaterThanOrEqual(0);
        expect(ch).toBeLessThanOrEqual(1);
      }
    }
  });

  it('clamps progress outside 0..1', () => {
    const out = makeAtmoState();
    blendAtmo(c, -4, out);
    expect(out.hemiI).toBe(1);
    blendAtmo(c, 9, out);
    expect(out.hemiI).toBe(3);
  });

  it('fills the object it is given and returns it (no allocation in the render loop)', () => {
    const out = makeAtmoState();
    const skyTop = out.skyTop;
    for (let k = 0; k < 500; k++) {
      expect(blendAtmo(c, k / 499, out)).toBe(out);
      expect(out.skyTop).toBe(skyTop);
    }
  });

  it('works with one key and rejects empty or unordered keys', () => {
    const out = makeAtmoState();
    blendAtmo(compileAtmo([KEYS[1]]), 0.5, out);
    expect(out.skyTop).toEqual([1, 1, 1]);
    expect(() => compileAtmo([])).toThrow();
    expect(() => compileAtmo([key(1, '#000000', 1), key(0, '#ffffff', 2)])).toThrow(/ascending/);
  });
});
