import { describe, expect, it } from 'vitest';
import { PORTAL, PORTAL_Z, pathX, smoothstep, terrainHeight } from './terrain';
import { buildLayout } from '@/three/scenes/home/layout';

describe('terrain', () => {
  it('returns finite heights across the whole map', () => {
    for (let x = -70; x <= 70; x += 7) for (let z = -75; z <= 30; z += 7) expect(Number.isFinite(terrainHeight(x, z))).toBe(true);
  });
  it('keeps the path walkable: nearly flat across its width', () => {
    for (let z = 16; z >= -16; z -= 2) {
      const c = pathX(z);
      const h0 = terrainHeight(c, z);
      expect(Math.abs(terrainHeight(c - 1.4, z) - h0)).toBeLessThan(0.4);
      expect(Math.abs(terrainHeight(c + 1.4, z) - h0)).toBeLessThan(0.4);
    }
  });
  it('has real hills away from the path', () => {
    let min = Infinity;
    let max = -Infinity;
    for (let x = -30; x <= 30; x += 2) {
      const h = terrainHeight(x + 12, 4);
      min = Math.min(min, h);
      max = Math.max(max, h);
    }
    expect(max - min).toBeGreaterThan(1);
  });
  it('places the portal above ground, at the end of the path', () => {
    expect(PORTAL.z).toBe(PORTAL_Z);
    expect(PORTAL.y).toBeGreaterThan(terrainHeight(PORTAL.x, PORTAL.z) + 2);
    expect(Math.abs(PORTAL.x - pathX(PORTAL_Z))).toBeLessThan(1e-9);
  });
  it('smoothstep clamps', () => {
    expect(smoothstep(0, 1, -1)).toBe(0);
    expect(smoothstep(0, 1, 2)).toBe(1);
  });
});

describe('homepage layout', () => {
  it('never puts pumpkins, trees or houses on the walking path', () => {
    const l = buildLayout(1);
    for (const p of l.pumpkins) expect(Math.abs(p.x - pathX(p.z))).toBeGreaterThan(2.2);
    for (const t of l.trees) expect(Math.abs(t.x - pathX(t.z))).toBeGreaterThan(4);
    for (const h of l.houses) expect(Math.abs(h.x - pathX(h.z))).toBeGreaterThan(5);
  });
  it('scales object counts with quality density', () => {
    expect(buildLayout(0.38).pumpkins.length).toBeLessThan(buildLayout(1).pumpkins.length);
    expect(buildLayout(0.38).trees.length).toBeLessThan(buildLayout(1).trees.length);
  });
  it('is deterministic', () => {
    expect(JSON.stringify(buildLayout(1))).toBe(JSON.stringify(buildLayout(1)));
  });
});
