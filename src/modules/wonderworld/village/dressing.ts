import * as THREE from 'three';
import type { Quality } from '@/lib/device';
import { pathX } from '@/lib/terrain';
import { flat, merge, paint, xf } from '@/three/world/geom';
import { color, flower, glowFlat, lampPost, mulberry, newParts, patchPumpkin, smoothstep, tree, type Parts, type V3 } from '@/three/kit/builders';
import { buildTerrain } from '@/three/kit/terrain';
import { SIGNPOST, SQUARE, villageGround, villageLayout, type CottageSpec } from './villageLayout';

/** Everything static in the village except the seven landmarks: ground, road, cottages, trees, lamps, flowers, pumpkins, signpost. */
export interface VillageSet {
  terrain: THREE.BufferGeometry;
  solid: THREE.BufferGeometry;
  glow: THREE.BufferGeometry;
  blobs: Parts['blobs'];
  dispose: () => void;
}

export const densityFor = (q: Quality) => (q === 'high' ? 1 : q === 'medium' ? 0.7 : 0.45);

const ROAD_HALF = 1.9;
const ROAD_CROSS: [number, string][] = [
  [-ROAD_HALF, '#c9a56a'],
  [-1.35, '#e2c58a'],
  [-0.55, '#f6e3b0'],
  [0.55, '#f6e3b0'],
  [1.35, '#e2c58a'],
  [ROAD_HALF, '#c9a56a'],
];

/** A ribbon of warm cobbled road that follows the path and the ground, 6 vertices across. */
function roadRibbon(): THREE.BufferGeometry {
  const rows: number[] = [];
  for (let z = 32; z >= -60; z -= 0.6) rows.push(z);
  const cols = ROAD_CROSS.length;
  const pos = new Float32Array(rows.length * cols * 3);
  const col = new Float32Array(rows.length * cols * 3);
  const c = new THREE.Color();
  rows.forEach((z, r) => {
    const cx = pathX(z);
    ROAD_CROSS.forEach(([off, hex], k) => {
      const x = cx + off;
      const i = (r * cols + k) * 3;
      pos[i] = x;
      pos[i + 1] = villageGround(x, z) + 0.06;
      pos[i + 2] = z;
      c.set(hex);
      // gentle brightness ripple so the road reads as stones, not paint
      const m = 0.94 + 0.08 * Math.sin(z * 2.3 + k * 1.7);
      col[i] = c.r * m;
      col[i + 1] = c.g * m;
      col[i + 2] = c.b * m;
    });
  });
  const idx: number[] = [];
  for (let r = 0; r < rows.length - 1; r++) {
    for (let k = 0; k < cols - 1; k++) {
      const a = r * cols + k;
      const b = a + 1;
      const d = a + cols;
      const e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function cottage(c: CottageSpec, out: Parts) {
  const y0 = villageGround(c.x, c.z);
  const place = (g: THREE.BufferGeometry, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) => xf(xf(g, p, s, r), [c.x, y0, c.z], c.scale, [0, c.yaw, 0]);
  out.solid.push(place(flat(new THREE.BoxGeometry(3.2, 2.4, 2.8), c.wall), [0, 1.0, 0]));
  out.solid.push(place(flat(new THREE.BoxGeometry(3.5, 0.3, 3.1), '#b896b8'), [0, -0.05, 0]));
  out.solid.push(place(flat(new THREE.ConeGeometry(2.7, 1.8, 4), c.roof), [0, 3.1, 0], 1, [0, Math.PI / 4, 0.03]));
  out.solid.push(place(flat(new THREE.BoxGeometry(0.5, 1.2, 0.5), '#a4748f'), [0.9, 3.5, -0.4]));
  out.solid.push(place(flat(new THREE.BoxGeometry(0.7, 1.35, 0.14), '#6b3d7a'), [0, 0.68, 1.4]));
  out.solid.push(place(flat(new THREE.BoxGeometry(1.1, 0.12, 0.5), '#e1d6f5'), [0, -0.1, 1.7]));
  [-1, 1].forEach((s) => out.glow.push(place(glowFlat(new THREE.BoxGeometry(0.62, 0.7, 0.1), '#ffd980', 1.7), [s * 1.0, 1.4, 1.42])));
  out.glow.push(place(glowFlat(new THREE.SphereGeometry(0.1, 6, 4), '#ffe9a0', 2.2), [0.55, 1.5, 1.55]));
  out.blobs.push({ x: c.x, z: c.z, r: 2.6 * c.scale });
}

/** The signpost beside the arrival square: post, boards and a golden star on top. The text is added in the scene. */
function signpost(out: Parts) {
  const y0 = villageGround(SIGNPOST.x, SIGNPOST.z);
  const place = (g: THREE.BufferGeometry, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) => xf(xf(g, p, s, r), [SIGNPOST.x, y0, SIGNPOST.z], 1, [0, SIGNPOST.yaw, 0]);
  out.solid.push(place(flat(new THREE.BoxGeometry(0.22, 3.2, 0.22), '#7a4b2a'), [0, 1.6, 0]));
  out.solid.push(place(flat(new THREE.BoxGeometry(3.9, 1.5, 0.16), '#a8693f'), [0, 3.0, 0.02]));
  out.solid.push(place(flat(new THREE.BoxGeometry(3.65, 1.25, 0.18), '#c98a52'), [0, 3.0, 0.03]));
  out.solid.push(place(flat(new THREE.BoxGeometry(2.3, 0.5, 0.14), '#a8693f'), [-0.6, 1.7, 0.02], 1, [0, 0, 0.06]));
  out.glow.push(place(glowFlat(new THREE.OctahedronGeometry(0.2, 0), '#ffd24a', 2.3), [0, 4.0, 0], [1, 1.4, 1]));
  out.blobs.push({ x: SIGNPOST.x, z: SIGNPOST.z, r: 1.4 });
}

export function buildVillage(quality: Quality): VillageSet {
  const density = densityFor(quality);
  const L = villageLayout(density);
  const rand = mulberry(31337);
  const out = newParts();

  // road first, so it is the base layer of the solid mesh
  out.solid.push(roadRibbon());
  L.cottages.forEach((c) => cottage(c, out));
  L.trees.forEach((t) => tree(t.x, t.z, t.s, t.color, rand, out, villageGround));
  L.pumpkins.forEach((p) => patchPumpkin(p.x, p.z, p.s, p.color, out, villageGround));
  L.flowers.forEach((f) => flower(f.x, f.z, f.color, out, villageGround));
  L.lamps.forEach((l) => lampPost(l.x, l.z, out, villageGround(l.x, l.z), 1.35, 0.17));
  signpost(out);

  const near = color('#8be8ab');
  const far = color('#3fae8e');
  const hill = color('#8d78e6');
  const mist = color('#7a63d6');
  const sand = color('#f3dcae');
  const high = quality === 'high';
  const terrain = buildTerrain({
    size: [120, 160],
    center: [0, -26],
    seg: high ? [110, 150] : [80, 110],
    height: villageGround,
    colour: (x, y, z, c) => {
      const d = Math.abs(x - pathX(z));
      c.copy(near).lerp(far, smoothstep(5, 30, d));
      c.lerp(hill, smoothstep(2.5, 7, y) * 0.5);
      c.lerp(mist, smoothstep(-50, -100, z) * 0.6);
      const n = Math.sin(x * 0.7) * Math.sin(z * 0.6) + Math.sin((x - z) * 0.35);
      c.offsetHSL(0, 0, n * 0.022);
      c.lerp(sand, 1 - smoothstep(SQUARE.r - 0.8, SQUARE.r + 0.6, Math.hypot(x - SQUARE.x, z - SQUARE.z)));
      // a soft verge of darker earth beside the road
      c.lerp(color('#7fa86a'), (1 - smoothstep(1.9, 3.2, d)) * 0.45);
    },
  });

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

/* ------------------------------------------------------------------ sky props (carried over from the old hub, merged) */

export interface SkySet {
  clouds: THREE.BufferGeometry;
  islands: THREE.BufferGeometry[];
  butterflies: THREE.BufferGeometry;
  dispose: () => void;
}

function cloudGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const rand = mulberry(77);
  const spots: [number, number, number, number, string][] = [
    [-34, 22, -34, 3.2, '#ffe0f0'],
    [-8, 28, -58, 4, '#ffd9ec'],
    [30, 24, -46, 3.6, '#fff0e0'],
    [52, 30, -76, 4.6, '#ffd9ec'],
    [-44, 30, -84, 4.2, '#ffe9f4'],
    [14, 26, -18, 2.6, '#ffe6f2'],
  ];
  for (const [x, y, z, s, hex] of spots) {
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.SphereGeometry(1, 10, 8);
      const base = color(hex);
      paint(puff, (_x, gy, _z, c) => c.copy(base).multiplyScalar(0.86 + 0.16 * gy));
      xf(puff, [x + (i - 2) * 0.95 * s * 0.5, y + Math.sin(i * 1.3) * 0.3 * s * 0.5 + rand() * 0.2, z], [s * (0.5 + rand() * 0.25), s * 0.42, s * 0.5]);
      parts.push(puff);
    }
  }
  return merge(parts);
}

function islandGeometry(grass: string, pumpkin: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(xf(flat(new THREE.ConeGeometry(2.7, 2.8, 9), '#8a7fb8'), [0, -1.1, 0], 1, [Math.PI, 0, 0]));
  parts.push(flat(new THREE.CylinderGeometry(2.9, 2.7, 0.5, 18), grass));
  const out = newParts();
  if (pumpkin) {
    patchPumpkin(0.4, 0.2, 1.2, '#ff8a1f', out, () => 0.25);
  } else {
    tree(0, 0, 0.75, '#f08ac0', mulberry(5), out, () => 0.25);
  }
  parts.push(...out.solid);
  return merge(parts);
}

function butterflyGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const cols = ['#ffb3d1', '#ffd24a', '#8fe3c0', '#b9a4ff'];
  cols.forEach((hex, i) => {
    const wing = (sx: number) => {
      const g = new THREE.CircleGeometry(0.2, 6);
      glowFlat(g, hex, 1.5);
      return xf(g, [i * 2.2 - 3.3 + sx * 0.18, 0, 0], [1, 0.8, 1], [0, sx * 0.5, 0]);
    };
    parts.push(wing(-1), wing(1));
  });
  return merge(parts);
}

export function buildSky(): SkySet {
  const clouds = cloudGeometry();
  const islands = [islandGeometry('#b9a4ff', false), islandGeometry('#ffd24a', true)];
  const butterflies = butterflyGeometry();
  return {
    clouds,
    islands,
    butterflies,
    dispose: () => {
      clouds.dispose();
      islands.forEach((g) => g.dispose());
      butterflies.dispose();
    },
  };
}
