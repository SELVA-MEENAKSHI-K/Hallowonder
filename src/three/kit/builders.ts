import * as THREE from 'three';
import { flat, paint, xf } from '@/three/world/geom';

/**
 * Shared scenery builders. Each one adds geometry that is already painted with vertex colours to a `Parts` bag,
 * so a whole scene merges into a few draw calls. Nothing here knows about a particular module.
 * Every placing function takes a `ground(x, z)` height function so props sit on the terrain they were given.
 */

export type V3 = [number, number, number];

/** A soft contact-shadow disc on the ground. */
export interface Blob {
  x: number;
  z: number;
  r: number;
}

/** The three outputs of a scene build: solid parts, glowing parts (bloom picks these up), and soft shadows. */
export interface Parts {
  solid: THREE.BufferGeometry[];
  glow: THREE.BufferGeometry[];
  blobs: Blob[];
}

export const newParts = (): Parts => ({ solid: [], glow: [], blobs: [] });

/** Small deterministic random numbers, so screenshots and measurements repeat exactly. */
export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const hash3 = (x: number, y: number, z: number) => {
  const s = Math.sin(Math.round(x * 50) * 12.9898 + Math.round(y * 50) * 78.233 + Math.round(z * 50) * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

/** Nudges vertices by a position-based hash, so shared corners move together and the shapes look hand-made. */
export function jitter(g: THREE.BufferGeometry, amt: number) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const h = hash3(x, y, z) - 0.5;
    p.setXYZ(i, x * (1 + amt * h), y * (1 + amt * h * 0.6), z * (1 + amt * h));
  }
  g.computeVertexNormals();
}

/** A bright colour that the bloom pass will pick up (values above 1 are intended). */
export const glowFlat = (g: THREE.BufferGeometry, hex: string, k: number) => paint(g, (_x, _y, _z, c) => c.set(hex).multiplyScalar(k));

export const color = (hex: string) => new THREE.Color(hex);

const TRUNK = '#7b4b63';

/** A faceted three-tier tree with a short trunk. */
export function tree(x: number, z: number, s: number, canopy: string, rand: () => number, out: Parts, ground: (x: number, z: number) => number) {
  const y0 = ground(x, z);
  const trunk = flat(new THREE.CylinderGeometry(0.17 * s, 0.28 * s, 1.9 * s, 6, 1), TRUNK);
  xf(trunk, [x, y0 + 0.8 * s, z]);
  out.solid.push(trunk);
  const base = color(canopy);
  const tiers: [number, number, number][] = [
    [1.4, 2.3, 1],
    [1.05, 3.2, 0.95],
    [0.68, 4.0, 0.85],
  ];
  tiers.forEach(([r, y, k], i) => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    jitter(g, 0.34);
    paint(g, (_x, gy, _z, c) => c.copy(base).multiplyScalar(0.7 + 0.4 * ((gy + 1) / 2) + i * 0.05));
    xf(g, [x + (rand() - 0.5) * 0.2 * s, y0 + y * s, z + (rand() - 0.5) * 0.2 * s], [r * s, r * s * 0.82 * k, r * s], [0, rand() * 6, 0]);
    out.solid.push(g);
  });
  out.blobs.push({ x, z, r: 1.7 * s });
}

/** A small ribbed pumpkin with a stem. */
export function patchPumpkin(x: number, z: number, s: number, hex: string, out: Parts, ground: (x: number, z: number) => number) {
  const y0 = ground(x, z);
  const g = new THREE.SphereGeometry(1, 14, 10);
  const col = color(hex);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const th = Math.atan2(p.getZ(i), p.getX(i));
    const w = Math.sqrt(Math.max(0, 1 - p.getY(i) * p.getY(i)));
    const k = 1 + 0.09 * Math.cos(8 * th) * w;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.8, p.getZ(i) * k);
  }
  paint(g, (_x, gy, _z, c) => c.copy(col).multiplyScalar(0.82 + 0.25 * gy));
  xf(g, [x, y0 + 0.78 * s * 0.8, z], s, [0, x * 3, 0]);
  out.solid.push(g);
  const stem = flat(new THREE.CylinderGeometry(0.08 * s, 0.12 * s, 0.3 * s, 6), '#6f8f3a');
  xf(stem, [x, y0 + 1.55 * s * 0.8, z]);
  out.solid.push(stem);
  out.blobs.push({ x, z, r: 1.2 * s });
}

/** A lamp post with a roof and a glowing bulb. `y0` is the ground height at the foot. */
export function lampPost(x: number, z: number, out: Parts, y0 = 0, bulbK = 2.1, bulbR = 0.2) {
  out.solid.push(xf(flat(new THREE.CylinderGeometry(0.06, 0.09, 1.9, 6), '#5b3d7a'), [x, y0 + 0.95, z]));
  out.solid.push(xf(flat(new THREE.BoxGeometry(0.34, 0.08, 0.34), '#5b3d7a'), [x, y0 + 1.95, z]));
  out.solid.push(xf(flat(new THREE.ConeGeometry(0.26, 0.2, 4), '#5b3d7a'), [x, y0 + 2.4, z], 1, [0, Math.PI / 4, 0]));
  out.glow.push(xf(glowFlat(new THREE.SphereGeometry(bulbR, 10, 8), '#ffd980', bulbK), [x, y0 + 2.15, z]));
  out.blobs.push({ x, z, r: 0.7 });
}

/** A tiny flower: a stem and a faceted bloom. */
export function flower(x: number, z: number, hex: string, out: Parts, ground: (x: number, z: number) => number) {
  const y0 = ground(x, z);
  const stem = flat(new THREE.CylinderGeometry(0.012, 0.016, 0.2, 3), '#4aa06a');
  xf(stem, [x, y0 + 0.09, z]);
  out.solid.push(stem);
  const bloom = flat(new THREE.IcosahedronGeometry(0.065, 0), hex);
  xf(bloom, [x, y0 + 0.21, z], [1, 0.8, 1]);
  out.solid.push(bloom);
}
