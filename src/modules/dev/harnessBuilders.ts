import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bladeGeometry, flat, merge, paint, xf } from '@/three/world/geom';
import type { Quality } from '@/lib/device';

/**
 * DEVELOPMENT ONLY. Geometry builders for the harness scene ("Moonlit Hollow"): rolling hills, a friendly crooked house,
 * a glowing forest, a star gate and a pumpkin patch. Everything is built once, painted with vertex colours and merged,
 * so the whole set of scenery costs only a handful of draw calls. This is a test set, not WonderWorld.
 */

type V3 = [number, number, number];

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

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Ground height. Flat inside 7 units of the middle (the cast walks there), then rolling hills. */
export function groundY(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const m = smoothstep(7, 24, r);
  const n = 2.4 + Math.sin(x * 0.13 + 0.7) * 1.6 + Math.sin(z * 0.11 - 1.2) * 1.5 + Math.sin((x + z) * 0.21) * 0.7;
  return m * Math.max(0, n);
}

const hash3 = (x: number, y: number, z: number) => {
  const s = Math.sin(Math.round(x * 50) * 12.9898 + Math.round(y * 50) * 78.233 + Math.round(z * 50) * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

/** Nudges vertices by a position-based hash, so shared corners move together and the shapes look hand-made. */
function jitter(g: THREE.BufferGeometry, amt: number) {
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
const glowFlat = (g: THREE.BufferGeometry, hex: string, k: number) => paint(g, (_x, _y, _z, c) => c.set(hex).multiplyScalar(k));

const C = (hex: string) => new THREE.Color(hex);

/* ------------------------------------------------------------------ terrain */

export function buildTerrain(seg: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(130, 130, seg, seg);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const near = C('#8be8ab');
  const far = C('#3fae8e');
  const hill = C('#8d78e6');
  const mist = C('#7a63d6');
  const sand = C('#f3dcae');
  paint(g, (x, y, z, c) => {
    const r = Math.hypot(x, z);
    c.copy(near).lerp(far, smoothstep(6, 28, r));
    c.lerp(hill, smoothstep(2.5, 6.5, y) * 0.5);
    c.lerp(mist, smoothstep(34, 64, r) * 0.55);
    const n = Math.sin(x * 0.7) * Math.sin(z * 0.6) + Math.sin((x - z) * 0.35);
    c.offsetHSL(0, 0, n * 0.022);
    c.lerp(sand, 1 - smoothstep(2.9, 3.7, r));
  });
  return g;
}

/* ------------------------------------------------------------------ pieces */

export interface Blob {
  x: number;
  z: number;
  r: number;
}

interface Parts {
  solid: THREE.BufferGeometry[];
  glow: THREE.BufferGeometry[];
  blobs: Blob[];
}

/** Where the sign stands, and the way it faces (towards the middle). The text is placed from these. */
export const SIGN_AT: V3 = [-5.2, 1.35, -1.6];
export const SIGN_TURN = Math.atan2(5.2, 1.6);
export const SIGN_TEXT_AT: V3 = [SIGN_AT[0] + Math.sin(SIGN_TURN) * 0.08, SIGN_AT[1], SIGN_AT[2] + Math.cos(SIGN_TURN) * 0.08];

const TRUNK = '#7b4b63';

function tree(x: number, z: number, s: number, canopy: string, rand: () => number, out: Parts) {
  const y0 = groundY(x, z);
  const trunk = flat(new THREE.CylinderGeometry(0.17 * s, 0.28 * s, 1.9 * s, 6, 1), TRUNK);
  xf(trunk, [x, y0 + 0.8 * s, z]);
  out.solid.push(trunk);
  const base = C(canopy);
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

function mushroom(x: number, z: number, s: number, cap: string, out: Parts) {
  const y0 = groundY(x, z);
  const stem = flat(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 0.9 * s, 8), '#fff0dc');
  xf(stem, [x, y0 + 0.4 * s, z]);
  out.solid.push(stem);
  const dome = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const col = C(cap);
  paint(dome, (_x, gy, _z, c) => c.copy(col).multiplyScalar(0.8 + 0.3 * gy));
  xf(dome, [x, y0 + 0.78 * s, z], [0.7 * s, 0.5 * s, 0.7 * s]);
  out.solid.push(dome);
  for (let k = 0; k < 6; k++) {
    const phi = k * 1.07 + x;
    const th = 0.45 + 0.22 * (k % 3);
    const spot = glowFlat(new THREE.SphereGeometry(1, 6, 4), '#fff6c8', 1.7);
    xf(spot, [x + Math.sin(th) * Math.cos(phi) * 0.69 * s, y0 + 0.78 * s + Math.cos(th) * 0.5 * s * 0.99, z + Math.sin(th) * Math.sin(phi) * 0.69 * s], [0.1 * s, 0.05 * s, 0.1 * s]);
    out.glow.push(spot);
  }
  out.blobs.push({ x, z, r: 0.8 * s });
}

/** A small ribbed pumpkin for the patch. */
function patchPumpkin(x: number, z: number, s: number, color: string, out: Parts) {
  const y0 = groundY(x, z);
  const g = new THREE.SphereGeometry(1, 14, 10);
  const col = C(color);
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

function house(hx: number, hz: number, out: Parts) {
  const hy = groundY(hx, hz);
  const theta = Math.atan2(-hx, -hz);
  const put = (g: THREE.BufferGeometry) => xf(g, [hx, hy, hz], 1, [0, theta, 0]);
  const add = (g: THREE.BufferGeometry, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) => out.solid.push(put(xf(g, p, s, r)));
  const lit = (g: THREE.BufferGeometry, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) => out.glow.push(put(xf(g, p, s, r)));
  // body, set into the hill
  add(flat(new THREE.BoxGeometry(5.2, 6, 4.6), '#ffcf9e'), [0, 1.5, 0]);
  add(flat(new THREE.BoxGeometry(5.6, 0.3, 5), '#c28aa8'), [0, 0.1, 0]);
  // crooked roof (four-sided cone) with a star on top
  add(flat(new THREE.ConeGeometry(4.3, 3.4, 4), '#7c4dff'), [0, 6.2, 0], 1, [0, Math.PI / 4, 0.05]);
  add(flat(new THREE.BoxGeometry(0.7, 1.6, 0.7), '#a4748f'), [1.5, 7.4, -0.8]);
  // round tower with an orange cap
  add(flat(new THREE.CylinderGeometry(1.15, 1.3, 7.8, 10), '#ffb7d5'), [3.4, 2.4, -0.4]);
  add(flat(new THREE.ConeGeometry(1.7, 2.8, 10), '#ff8a1f'), [3.4, 7.7, -0.4], 1, [0, 0, -0.06]);
  glowStar(lit, [3.34, 9.45, -0.4]);
  // door with an arch and two steps
  add(flat(new THREE.BoxGeometry(1.2, 1.7, 0.2), '#6b3d7a'), [0, 0.35 + 0.0, 2.35]);
  add(flat(new THREE.BoxGeometry(2, 0.22, 1), '#cdbfe8'), [0, -0.5, 2.9]);
  add(flat(new THREE.BoxGeometry(1.5, 0.22, 0.7), '#e1d6f5'), [0, -0.3, 3.3]);
  // windows glow warm (they bloom)
  const win = (p: V3, s: V3) => lit(glowFlat(new THREE.BoxGeometry(1, 1, 0.1), '#ffd980', 1.9), p, s);
  win([-1.7, 1.9, 2.33], [0.8, 1.05, 1]);
  win([1.7, 1.9, 2.33], [0.8, 1.05, 1]);
  win([-1.7, 3.6, 2.33], [0.7, 0.9, 1]);
  win([1.7, 3.6, 2.33], [0.7, 0.9, 1]);
  lit(glowFlat(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 12), '#ffe8a0', 1.9), [3.4, 4.8, 0.85], 1, [Math.PI / 2, 0, 0]);
  lit(glowFlat(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 12), '#ffe8a0', 1.9), [3.4, 2.4, 0.85], 1, [Math.PI / 2, 0, 0]);
  lit(glowFlat(new THREE.BoxGeometry(0.9, 1.5, 0.06), '#ffbf5a', 1.2), [0, 0.35, 2.47]);
  out.blobs.push({ x: hx, z: hz, r: 6 });
}

/** A five-point star made of two thin boxes' worth of triangles. Used as a roof ornament. */
function glowStar(lit: (g: THREE.BufferGeometry, p: V3, s?: V3 | number, r?: V3) => void, p: V3) {
  lit(glowFlat(new THREE.OctahedronGeometry(0.34, 0), '#ffd24a', 2.2), p, [1, 1.35, 1]);
}

function gate(out: Parts) {
  const z = -7.2;
  const stone = '#a99be8';
  [-2.5, 2.5].forEach((x) => {
    out.solid.push(xf(flat(new THREE.CylinderGeometry(0.38, 0.48, 3.4, 8), stone), [x, 1.7, z]));
    out.solid.push(xf(flat(new THREE.SphereGeometry(0.5, 8, 6), '#cdbfe8'), [x, 3.5, z]));
    out.blobs.push({ x, z, r: 1.2 });
  });
  const arc = flat(new THREE.TorusGeometry(2.5, 0.26, 8, 28, Math.PI), stone);
  out.solid.push(xf(arc, [0, 3.4, z]));
  for (let k = 0; k <= 12; k++) {
    const a = (k / 12) * Math.PI;
    const bulb = glowFlat(new THREE.SphereGeometry(0.1, 6, 4), k % 2 ? '#ffd24a' : '#ffb3d1', 2.2);
    out.glow.push(xf(bulb, [Math.cos(a) * 2.5, 3.4 + Math.sin(a) * 2.5 - 0.34, z + 0.05]));
  }
  const star = glowFlat(new THREE.OctahedronGeometry(0.42, 0), '#fff0a8', 2.4);
  out.glow.push(xf(star, [0, 6.2, z], [1, 1.4, 1]));
}

function lampPost(x: number, z: number, out: Parts) {
  out.solid.push(xf(flat(new THREE.CylinderGeometry(0.06, 0.09, 1.9, 6), '#5b3d7a'), [x, 0.95, z]));
  out.solid.push(xf(flat(new THREE.BoxGeometry(0.34, 0.08, 0.34), '#5b3d7a'), [x, 1.95, z]));
  out.solid.push(xf(flat(new THREE.ConeGeometry(0.26, 0.2, 4), '#5b3d7a'), [x, 2.4, z], 1, [0, Math.PI / 4, 0]));
  out.glow.push(xf(glowFlat(new THREE.SphereGeometry(0.2, 8, 6), '#ffd980', 2.1), [x, 2.15, z]));
  out.blobs.push({ x, z, r: 0.7 });
}

function crystals(x: number, z: number, out: Parts) {
  const y0 = groundY(x, z);
  const cols = ['#b9a4ff', '#ffb3d1', '#8fe3c0'];
  for (let k = 0; k < 5; k++) {
    const a = k * 1.3;
    const g = glowFlat(new THREE.ConeGeometry(0.2 + 0.05 * (k % 3), 1 + 0.35 * (k % 3), 5), cols[k % 3], 1.6);
    xf(g, [x + Math.cos(a) * 0.35, y0 + 0.5 + 0.17 * (k % 3), z + Math.sin(a) * 0.35], 1, [Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3]);
    out.glow.push(g);
  }
}

/* ------------------------------------------------------------------ the whole set */

export interface Scenery {
  terrain: THREE.BufferGeometry;
  solid: THREE.BufferGeometry;
  glow: THREE.BufferGeometry;
  blobs: Blob[];
  dispose: () => void;
}

export function buildScenery(quality: Quality): Scenery {
  const rand = mulberry(20241031);
  const out: Parts = { solid: [], glow: [], blobs: [] };
  const high = quality === 'high';
  const low = quality === 'low';

  // path of stepping stones, in front of and behind the pedestal
  const stones: V3[] = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    stones.push([Math.sin(t * 4.2 + 0.6) * 1.2, 0, 3.7 + t * 5.4]);
  }
  for (let i = 0; i < 5; i++) stones.push([Math.sin(i * 1.4) * 0.5, 0, -3.5 - i * 0.75]);
  stones.forEach(([x, , z], i) => {
    const s = 0.8 + rand() * 0.35;
    const g = flat(new THREE.CylinderGeometry(0.55 * s, 0.62 * s, 0.1, 9), i % 2 ? '#e8dcc8' : '#d2c6f2');
    xf(g, [x, 0.05, z], 1, [0, rand() * 3, 0]);
    out.solid.push(g);
  });

  // pedestal: three round tiers and a glowing rune ring
  out.solid.push(xf(flat(new THREE.CylinderGeometry(1.45, 1.55, 0.2, 16), '#cdbfe8'), [0, 0.1, 0]));
  out.solid.push(xf(flat(new THREE.CylinderGeometry(1.15, 1.3, 0.22, 16), '#b9a4ff'), [0, 0.3, 0]));
  out.solid.push(xf(flat(new THREE.CylinderGeometry(0.85, 1.0, 0.18, 16), '#e1d6f5'), [0, 0.5, 0]));
  out.glow.push(xf(glowFlat(new THREE.TorusGeometry(1.38, 0.035, 5, 40), '#ffd24a', 1.9), [0, 0.22, 0], 1, [Math.PI / 2, 0, 0]));
  out.blobs.push({ x: 0, z: 0, r: 2.6 });

  house(-8.5, -14.5, out);
  gate(out);
  [[-4.1, 5.9], [2.7, 4.6], [-3.1, 6.6]].forEach(([x, z]) => lampPost(x, z, out));

  // sign post (the board is behind the 3D text): small, at the left edge of the clearing, turned towards the pumpkin
  out.solid.push(xf(flat(new THREE.BoxGeometry(0.14, 1.4, 0.14), '#7a4b2a'), [SIGN_AT[0], 0.7, SIGN_AT[2]]));
  out.solid.push(xf(flat(new THREE.BoxGeometry(2.7, 0.95, 0.1), '#a8693f'), [SIGN_AT[0], SIGN_AT[1], SIGN_AT[2]], 1, [0, SIGN_TURN, 0]));
  out.solid.push(xf(flat(new THREE.BoxGeometry(2.5, 0.78, 0.12), '#c98a52'), [SIGN_AT[0], SIGN_AT[1], SIGN_AT[2]], 1, [0, SIGN_TURN, 0]));
  out.blobs.push({ x: SIGN_AT[0], z: SIGN_AT[2], r: 1.2 });

  // glowing mushrooms and crystals
  const caps = ['#ff7eb6', '#9d7cff', '#ff9a3c'];
  [[6.6, -4.6, 1.5], [7.6, -3.4, 0.9], [5.7, -3.2, 0.7], [-5.6, -3.6, 1.1], [-6.5, -2.6, 0.7], [-4.7, -4.6, 0.8]].forEach(([x, z, s], i) => mushroom(x, z, s, caps[i % 3], out));
  crystals(7.4, -6.2, out);
  crystals(-6.6, -6.6, out);

  // a pumpkin patch beside the path and by the gate
  const pcols = ['#ff8a1f', '#ff9a3c', '#f07a10', '#ffb43a', '#ff8a1f'];
  const patch: [number, number, number][] = [[-3.6, 6.4, 0.7], [-4.3, 5.6, 0.5], [-3.2, 5.4, 0.42], [4.4, 7.6, 0.62], [5.1, 6.6, 0.45], [-4.6, -6.2, 0.6], [4.2, -6.4, 0.72], [3.6, -5.5, 0.4], [-3.1, -5.6, 0.45]];
  patch.forEach(([x, z, s], i) => patchPumpkin(x, z, s, pcols[i % pcols.length], out));

  // the friendship forest: a ring of trees with a gap in front of the house, so it stays in view
  const canopies = ['#ffb43a', '#ff8a1f', '#f08ac0', '#6fdcb0', '#8a6be0', '#3fc0a0'];
  const treeCount = high ? 38 : low ? 18 : 28;
  let placed = 0;
  let tries = 0;
  while (placed < treeCount && tries < 600) {
    tries++;
    const a = rand() * Math.PI * 2;
    const r = 11 + rand() * 24;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x + 8.5, z + 14.5) < 7.5) continue; // keep the house clear
    if (x > -5 && x < 5 && z > 8 && z < 14) continue; // keep the start camera's foreground clear
    tree(x, z, 0.85 + rand() * 0.9, canopies[Math.floor(rand() * canopies.length)], rand, out);
    placed++;
  }

  // flowers
  const flowerCount = high ? 170 : low ? 60 : 110;
  const fcols = ['#ffb3d1', '#ffd24a', '#b9a4ff', '#ffffff', '#ff8a8a'];
  for (let i = 0; i < flowerCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 3.9 + rand() * 9;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y0 = groundY(x, z);
    const stem = flat(new THREE.CylinderGeometry(0.012, 0.016, 0.2, 3), '#4aa06a');
    xf(stem, [x, y0 + 0.09, z]);
    out.solid.push(stem);
    const bloom = flat(new THREE.IcosahedronGeometry(0.065, 0), fcols[i % fcols.length]);
    xf(bloom, [x, y0 + 0.21, z], [1, 0.8, 1]);
    out.solid.push(bloom);
  }

  const terrain = buildTerrain(high ? 96 : 68);
  const solid = merge(out.solid);
  const glow = merge(out.glow);
  return {
    terrain,
    solid,
    glow,
    blobs: out.blobs,
    dispose: () => {
      terrain.dispose();
      solid.dispose();
      glow.dispose();
    },
  };
}

/* ------------------------------------------------------------------ hero objects */

export interface PumpkinGeo {
  body: THREE.BufferGeometry;
  face: THREE.BufferGeometry;
}

/** The big jack-o'-lantern: a ribbed body with a dimple, a curled vine and leaves, and a warm friendly face. */
export function buildPumpkin(): PumpkinGeo {
  let sph: THREE.BufferGeometry = new THREE.SphereGeometry(1, 56, 40);
  sph.deleteAttribute('uv');
  sph.deleteAttribute('normal');
  sph = mergeVertices(sph, 1e-4);
  const p = sph.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const th = Math.atan2(z, x);
    const w = Math.sqrt(Math.max(0, 1 - y * y));
    let k = 1 + 0.085 * Math.cos(8 * th) * w;
    k *= 1 - 0.2 * smoothstep(0.82, 1, Math.abs(y)); // the dimple at the top and bottom
    p.setXYZ(i, x * k * 0.95, y * 0.8 * (1 - 0.09 * smoothstep(0.7, 1, Math.abs(y))) + 0, z * k * 0.95);
  }
  sph.computeVertexNormals();
  const ridge = C('#ffa53a');
  const groove = C('#d4580c');
  const top = C('#9a5a14');
  paint(sph, (x, y, z, c) => {
    const th = Math.atan2(z, x);
    const t = 0.5 + 0.5 * Math.cos(8 * th);
    c.copy(groove).lerp(ridge, t);
    c.lerp(top, smoothstep(0.62, 0.8, y) * 0.8);
    c.multiplyScalar(0.85 + 0.3 * smoothstep(-0.8, 0.6, y));
  });
  const parts: THREE.BufferGeometry[] = [sph];
  const stem = flat(new THREE.CylinderGeometry(0.1, 0.19, 0.42, 8), '#7d9a3c');
  xf(stem, [0.02, 0.88, 0], 1, [0, 0, -0.18]);
  parts.push(stem);
  const vine = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        const a = t * Math.PI * 3.2;
        return new THREE.Vector3(0.1 + Math.cos(a) * 0.2 * (1 - t * 0.5), 0.82 + t * 0.12 - 0.02 * i, Math.sin(a) * 0.2 * (1 - t * 0.5));
      }),
    ),
    24,
    0.02,
    5,
  );
  parts.push(flat(vine, '#58b05a'));
  parts.push(xf(bladeGeometry(0.55, 0.3, 0.3, '#3f9a4a', '#8fd25a'), [0.12, 0.85, 0.05], 1, [-0.9, 0.6, 0.5]));
  parts.push(xf(bladeGeometry(0.45, 0.26, 0.25, '#3f9a4a', '#8fd25a'), [-0.1, 0.84, -0.04], 1, [-0.8, 3.4, -0.4]));
  const body = merge(parts);

  // the glowing face (eyes, smile, cheeks)
  const fp: THREE.BufferGeometry[] = [];
  [-0.34, 0.34].forEach((x) => fp.push(xf(glowFlat(new THREE.SphereGeometry(1, 12, 8), '#ffd98a', 1.25), [x, 0.12, 0.82], [0.13, 0.17, 0.12])));
  [-0.34, 0.34].forEach((x) => fp.push(xf(glowFlat(new THREE.SphereGeometry(1, 6, 4), '#ffffff', 1.5), [x + 0.03, 0.17, 0.93], [0.045, 0.06, 0.04])));
  fp.push(xf(glowFlat(new THREE.TorusGeometry(0.34, 0.05, 8, 26, Math.PI), '#ffd98a', 1.25), [0, -0.1, 0.84], [1, 1, 0.9], [0, 0, Math.PI]));
  [-0.56, 0.56].forEach((x) => fp.push(xf(glowFlat(new THREE.SphereGeometry(1, 10, 6), '#ff9bc4', 1.0), [x, -0.04, 0.68], [0.12, 0.08, 0.06])));
  return { body, face: merge(fp) };
}

/** A five-pointed star, thick and slightly rounded, centred on the origin. */
export function buildStar(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.42 : 0.2;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 2 });
  g.translate(0, 0, -0.05);
  g.computeVertexNormals();
  return g;
}

/** A paper lantern: a ribbed barrel with gold caps and a tassel. Vertex colours carry the glow. */
export function buildLantern(): THREE.BufferGeometry {
  const profile = [
    [0.08, -0.4],
    [0.28, -0.35],
    [0.37, -0.15],
    [0.4, 0.05],
    [0.36, 0.27],
    [0.24, 0.38],
    [0.08, 0.41],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(profile, 24);
  const pink = C('#ff8ec6');
  paint(body, (x, _y, z, c) => {
    const th = Math.atan2(z, x);
    c.copy(pink).multiplyScalar(1.15 + 0.35 * (Math.cos(th * 10) > 0 ? 1 : 0));
  });
  const parts: THREE.BufferGeometry[] = [body];
  parts.push(xf(glowFlat(new THREE.CylinderGeometry(0.13, 0.17, 0.07, 10), '#ffd24a', 1.6), [0, 0.44, 0]));
  parts.push(xf(glowFlat(new THREE.CylinderGeometry(0.17, 0.13, 0.07, 10), '#ffd24a', 1.6), [0, -0.44, 0]));
  parts.push(xf(glowFlat(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), '#ffd24a', 1.6), [0, -0.62, 0]));
  parts.push(xf(glowFlat(new THREE.SphereGeometry(0.05, 6, 4), '#ffd24a', 2), [0, -0.78, 0]));
  parts.push(xf(glowFlat(new THREE.TorusGeometry(0.1, 0.012, 4, 12, Math.PI), '#ffd24a', 1.6), [0, 0.47, 0]));
  return merge(parts);
}

/** The inside of the firefly jar: a glowing core and a few bright fireflies. */
export function buildJarInner(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [xf(glowFlat(new THREE.SphereGeometry(0.1, 10, 8), '#9ff5d0', 2.4), [0, 0, 0])];
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26;
    parts.push(xf(glowFlat(new THREE.SphereGeometry(0.035, 6, 4), k % 2 ? '#fff0a0' : '#c8ffe8', 3), [Math.cos(a) * 0.19, ((k % 3) - 1) * 0.1, Math.sin(a) * 0.19]));
  }
  return merge(parts);
}

/** The jar's cork and rim. */
export function buildJarCork(): THREE.BufferGeometry {
  return merge([
    xf(flat(new THREE.CylinderGeometry(0.15, 0.13, 0.14, 10), '#b5793f'), [0, 0.4, 0]),
    xf(flat(new THREE.TorusGeometry(0.17, 0.025, 5, 14), '#e8c45a'), [0, 0.33, 0], 1, [Math.PI / 2, 0, 0]),
  ]);
}
