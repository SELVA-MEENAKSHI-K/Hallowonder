import * as THREE from 'three';
import { bladeGeometry, flat, merge, paint, xf } from '@/three/world/geom';

/**
 * Procedural plants for the Memory Garden. Each plant is two merged, vertex-coloured geometries:
 *  - `stem`: a gently curved stalk with leaves, 1 unit tall, base at the origin;
 *  - `bloom`: the flower head, centred on its own origin, meant to sit on top of the stem.
 * Geometries are shared and live for the whole session (they are small), so scenes can instance them.
 * Swap any of these for an authored model later through the Asset manifest.
 */
export type PlantType = 'marigold' | 'sunflower' | 'moonflower' | 'pumpkinvine' | 'starbloom' | 'rosebud';
export const PLANT_TYPES: PlantType[] = ['marigold', 'sunflower', 'moonflower', 'pumpkinvine', 'starbloom', 'rosebud'];

const TAU = Math.PI * 2;

interface RingOpts {
  count: number;
  len: number;
  width: number;
  /** angle above horizontal, radians */
  elev: number;
  curl: number;
  y?: number;
  radius?: number;
  phase?: number;
  base: string;
  tip: string;
}
/** Petals arranged round an upward axis. */
function petalRing(o: RingOpts): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < o.count; i++) {
    const g = bladeGeometry(o.len, o.width, o.curl, o.base, o.tip, 5, 0.5);
    g.rotateX(Math.PI / 2 - o.elev);
    g.translate(0, o.y ?? 0, o.radius ?? 0.04);
    g.rotateY((i / o.count) * TAU + (o.phase ?? 0));
    out.push(g);
  }
  return out;
}

function stemGeometry(leafCount: number, leafColor: [string, string]): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.035, 0.34, 0.02), new THREE.Vector3(-0.025, 0.68, -0.01), new THREE.Vector3(0, 1, 0)]);
  const tube = new THREE.TubeGeometry(curve, 16, 0.03, 6, false);
  const lo = new THREE.Color('#2f8a56');
  const hi = new THREE.Color('#7fe0a0');
  paint(tube, (_x, y, _z, c) => c.copy(lo).lerp(hi, Math.min(1, Math.max(0, y))));
  const parts: THREE.BufferGeometry[] = [tube];
  const spec = [
    { y: 0.2, a: 0.4, len: 0.4, w: 0.2, tilt: 0.95 },
    { y: 0.42, a: 0.4 + Math.PI * 0.95, len: 0.36, w: 0.18, tilt: 0.85 },
    { y: 0.62, a: 0.4 + Math.PI * 0.45, len: 0.28, w: 0.14, tilt: 0.7 },
  ].slice(0, leafCount);
  for (const s of spec) {
    const leaf = bladeGeometry(s.len, s.w, 0.1, leafColor[0], leafColor[1], 6, 0.5);
    leaf.rotateX(Math.PI / 2 - (Math.PI / 2 - s.tilt) * 0.9); // lean out from the stalk
    leaf.translate(0, s.y, 0.02);
    leaf.rotateY(s.a);
    parts.push(leaf);
  }
  return merge(parts);
}

function sunflower(): THREE.BufferGeometry {
  const parts = [
    ...petalRing({ count: 16, len: 0.3, width: 0.15, elev: 0.1, curl: 0.05, radius: 0.13, base: '#e8870c', tip: '#ffd84a' }),
    ...petalRing({ count: 15, len: 0.26, width: 0.14, elev: 0.38, curl: 0.08, y: 0.012, radius: 0.12, phase: 0.2, base: '#f0a010', tip: '#ffe55a' }),
  ];
  const disc = new THREE.SphereGeometry(0.17, 22, 10, 0, TAU, 0, Math.PI / 2);
  disc.scale(1, 0.4, 1);
  const dark = new THREE.Color('#3f220f');
  const mid = new THREE.Color('#9a6a2a');
  const rim = new THREE.Color('#c9a03a');
  paint(disc, (x, _y, z, c) => {
    const r = Math.hypot(x, z) / 0.17;
    const a = Math.atan2(z, x);
    const seeds = 0.5 + 0.5 * Math.sin(a * 8 + r * 20);
    c.copy(dark).lerp(mid, seeds * Math.min(1, r * 1.2)).lerp(rim, Math.max(0, r - 0.8) * 4);
  });
  parts.push(disc);
  const back = new THREE.SphereGeometry(0.15, 12, 8, 0, TAU, Math.PI / 2, Math.PI / 2);
  back.scale(1, 0.5, 1);
  parts.push(flat(back, '#4f9a55'));
  const g = merge(parts);
  g.rotateX(1.1); // the face looks forward and slightly up
  return g;
}

function marigold(): THREE.BufferGeometry {
  const layers: RingOpts[] = [
    { count: 14, len: 0.24, width: 0.14, elev: 0.5, curl: 0.1, radius: 0.05, base: '#c4510f', tip: '#ffb52a' },
    { count: 12, len: 0.2, width: 0.13, elev: 0.8, curl: 0.12, y: 0.03, radius: 0.04, phase: 0.25, base: '#d9640f', tip: '#ffc236' },
    { count: 9, len: 0.16, width: 0.12, elev: 1.1, curl: 0.12, y: 0.06, radius: 0.03, phase: 0.5, base: '#e8780f', tip: '#ffd24a' },
    { count: 6, len: 0.12, width: 0.1, elev: 1.35, curl: 0.1, y: 0.09, radius: 0.02, phase: 0.1, base: '#f09010', tip: '#ffe070' },
  ];
  const parts = layers.flatMap(petalRing);
  const cup = new THREE.SphereGeometry(0.1, 12, 8, 0, TAU, Math.PI / 2, Math.PI / 2);
  cup.scale(1, 0.8, 1);
  parts.push(flat(cup, '#4f9a55'));
  parts.push(flat(xf(new THREE.SphereGeometry(0.05, 10, 8), [0, 0.1, 0]), '#ffcf3a'));
  return merge(parts);
}

/** A trumpet flower: the radius follows a flared profile with five soft pleats. */
function moonflower(): THREE.BufferGeometry {
  const rings = 10;
  const around = 30;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= rings; j++) {
    const v = j / rings;
    for (let i = 0; i <= around; i++) {
      const u = (i / around) * TAU;
      const r = 0.045 + 0.2 * Math.pow(v, 1.7) + 0.035 * Math.sin(u * 5) * v * v;
      pos.push(Math.cos(u) * r, v * 0.32, Math.sin(u) * r);
    }
  }
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i;
      const b = a + around + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const bell = new THREE.BufferGeometry();
  bell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bell.setIndex(idx);
  bell.computeVertexNormals();
  const lo = new THREE.Color('#8f78ff');
  const hi = new THREE.Color('#f4efff');
  paint(bell, (_x, y, _z, c) => c.copy(lo).lerp(hi, Math.pow(Math.min(1, y / 0.32), 1.3)));
  const core = flat(xf(new THREE.SphereGeometry(0.085, 12, 10), [0, 0.1, 0]), '#ffffff');
  const parts: THREE.BufferGeometry[] = [bell, core];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    const st = flat(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 4), '#fff2a8');
    xf(st, [Math.cos(a) * 0.035, 0.2, Math.sin(a) * 0.035], 1, [Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2]);
    parts.push(st);
    parts.push(flat(xf(new THREE.SphereGeometry(0.014, 6, 5), [Math.cos(a) * 0.05, 0.3, Math.sin(a) * 0.05]), '#ffd24a'));
  }
  return merge(parts);
}

function miniPumpkin(scale: number, at: [number, number, number]): THREE.BufferGeometry[] {
  const low = new THREE.Color('#d9540a');
  const high = new THREE.Color('#ffa23a');
  const body: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.SphereGeometry(0.17, 12, 9);
    s.scale(0.62, 0.95, 1);
    s.rotateY((i / 5) * Math.PI);
    paint(s, (x, y, z, c) => c.copy(low).lerp(high, THREE.MathUtils.clamp((y + 0.16) / 0.32, 0, 1) * (0.55 + 0.45 * Math.abs(Math.cos(Math.atan2(z, x) * 2.5)))));
    body.push(s);
  }
  const stem = flat(xf(new THREE.CylinderGeometry(0.02, 0.03, 0.08, 6), [0, 0.17, 0], 1, [0, 0, 0.2]), '#4f9a55');
  const g = merge([...body, stem]);
  g.scale(scale, scale, scale);
  g.translate(...at);
  return [g];
}

function pumpkinvine(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    pts.push(new THREE.Vector3(Math.cos(t * 9) * 0.1 * (1 - t * 0.4) - 0.04, t * 0.28, Math.sin(t * 9) * 0.1 * (1 - t * 0.4)));
  }
  const tendril = flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.013, 5, false), '#6fcf97');
  const leaf = bladeGeometry(0.2, 0.14, 0.06, '#3f9a5f', '#8fe3a8', 4, 0.4);
  leaf.rotateX(1.0);
  leaf.translate(0.05, 0.02, 0);
  leaf.rotateY(-0.8);
  return merge([tendril, leaf, ...miniPumpkin(0.85, [0.1, 0.14, 0.12])]);
}

function starbloom(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.115 : 0.27;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const star = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2, curveSegments: 1 });
  star.translate(0, 0, -0.04);
  const core = new THREE.Color('#fffbe0');
  const edge = new THREE.Color('#ffd24a');
  paint(star, (x, y, _z, c) => c.copy(core).lerp(edge, Math.min(1, Math.hypot(x, y) / 0.27)));
  const parts: THREE.BufferGeometry[] = [star];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    parts.push(flat(xf(new THREE.OctahedronGeometry(0.035, 0), [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0]), '#ffe58a'));
  }
  return merge(parts);
}

function rosebud(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const rings: RingOpts[] = [
    { count: 7, len: 0.2, width: 0.16, elev: 0.5, curl: 0.16, y: 0, radius: 0.12, phase: 0, base: '#c42a63', tip: '#ff8fb8' },
    { count: 5, len: 0.18, width: 0.15, elev: 0.95, curl: 0.2, y: 0.02, radius: 0.085, phase: 0.6, base: '#d6346f', tip: '#ff9bc3' },
    { count: 4, len: 0.15, width: 0.13, elev: 1.25, curl: 0.22, y: 0.05, radius: 0.05, phase: 1.1, base: '#e8457d', tip: '#ffb0cf' },
  ];
  rings.forEach((r) => parts.push(...petalRing(r)));
  const bud = new THREE.SphereGeometry(0.075, 12, 10);
  bud.scale(1, 1.35, 1);
  parts.push(flat(xf(bud, [0, 0.11, 0]), '#f0568c'));
  for (let i = 0; i < 5; i++) {
    const sepal = bladeGeometry(0.17, 0.05, 0.03, '#3f9a5f', '#6fcf97', 3, 0.5);
    sepal.rotateX(Math.PI / 2 + 0.55);
    sepal.translate(0, -0.015, 0.05);
    sepal.rotateY((i / 5) * TAU);
    parts.push(sepal);
  }
  const g = merge(parts);
  g.rotateX(0.5);
  return g;
}

const BUILD: Record<PlantType, () => THREE.BufferGeometry> = { marigold, sunflower, moonflower, pumpkinvine, starbloom, rosebud };
const LEAF: Record<PlantType, [string, string]> = {
  marigold: ['#2f8a56', '#6fcf97'],
  sunflower: ['#2f8a4f', '#8fe38a'],
  moonflower: ['#3a8f78', '#8fe3c0'],
  pumpkinvine: ['#3f9a5f', '#8fe3a8'],
  starbloom: ['#3a9a6a', '#9fe8b8'],
  rosebud: ['#2f8a56', '#6fcf97'],
};

export interface PlantKit {
  stem: THREE.BufferGeometry;
  bloom: THREE.BufferGeometry;
}
const cache = new Map<PlantType, PlantKit>();

export function asPlantType(id: string): PlantType {
  return (PLANT_TYPES as string[]).includes(id) ? (id as PlantType) : 'sunflower';
}

export function getPlantKit(type: PlantType): PlantKit {
  let k = cache.get(type);
  if (!k) {
    k = { stem: stemGeometry(type === 'pumpkinvine' ? 3 : 3, LEAF[type]), bloom: BUILD[type]() };
    cache.set(type, k);
  }
  return k;
}

/** Real-world-ish sizes the scene uses (in world units). */
export const STEM_HEIGHT = [0.14, 0.5, 0.9, 1.3];
export const BLOOM_SCALE = [0, 0.32, 0.78, 1];
