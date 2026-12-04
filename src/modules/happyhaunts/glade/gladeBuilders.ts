import * as THREE from 'three';
import type { Quality } from '@/lib/device';
import { color, flower, glowFlat, lampPost, mulberry, newParts, tree, type Parts, type V3 } from '@/three/kit/builders';
import { buildTerrain } from '@/three/kit/terrain';
import { flat, merge, paint, xf } from '@/three/world/geom';
import { gladeGround, STATIONS } from './gladeLayout';

/** Everything static and shared in the glade: ground, a soft path between stations, mushrooms, fireflies' jars posts, a crystal arch. */
export interface GladeSet {
  terrain: THREE.BufferGeometry;
  solid: THREE.BufferGeometry;
  glow: THREE.BufferGeometry;
  blobs: Parts['blobs'];
  dispose: () => void;
}

export const densityFor = (q: Quality) => (q === 'high' ? 1 : q === 'medium' ? 0.7 : 0.5);

/** A soft moss path linking the five stations, a ribbon of rounded stones. */
function pathRibbon(out: Parts) {
  const pts = STATIONS.map((s) => new THREE.Vector3(s.x, gladeGround(s.x, s.z) + 0.03, s.z));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const n = 80;
  const half = 0.9;
  const rows: THREE.Vector3[][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    rows.push([p.clone().addScaledVector(side, -half), p.clone().addScaledVector(side, half)]);
  }
  const pos: number[] = [];
  const idx: number[] = [];
  rows.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < rows.length - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  flat(g, '#c9a8e8');
  out.solid.push(g);
}

/** A small glowing mushroom, the glade's own prop (distinct from WonderWorld's cottages and trees). */
function mushroom(x: number, z: number, s: number, cap: string, out: Parts, ground: (x: number, z: number) => number) {
  const y0 = ground(x, z);
  out.solid.push(xf(flat(new THREE.CylinderGeometry(0.1 * s, 0.14 * s, 0.4 * s, 7), '#f4e9d8'), [x, y0 + 0.2 * s, z]));
  const capG = new THREE.SphereGeometry(0.34 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 1.9);
  paint(capG, (_cx: number, cy: number, _cz: number, c: THREE.Color) => c.set(cap).multiplyScalar(0.85 + (0.25 * (cy / (0.34 * s) + 1)) / 2));
  out.solid.push(xf(capG, [x, y0 + 0.42 * s, z], 1, [Math.PI, 0, 0]));
  out.glow.push(xf(glowFlat(new THREE.SphereGeometry(0.06 * s, 8, 6), '#fff3c0', 1.8), [x, y0 + 0.44 * s, z]));
  out.blobs.push({ x, z, r: 0.5 * s });
}

/** A gentle crystal arch marking the glade's entrance, in the shared violet/gold palette. */
function crystalArch(x: number, z: number, out: Parts) {
  const y0 = gladeGround(x, z);
  [-1, 1].forEach((s) => {
    out.solid.push(xf(flat(new THREE.ConeGeometry(0.4, 3.4, 6), '#b9a4ff'), [x + s * 1.6, y0 + 1.7, z], [1, 1, 0.6], [0, 0, s * 0.12]));
    out.glow.push(xf(glowFlat(new THREE.OctahedronGeometry(0.16, 0), '#ffd24a', 2), [x + s * 1.6, y0 + 3.3, z]));
  });
  out.blobs.push({ x, z, r: 2.2 });
}

export function buildGlade(quality: Quality): GladeSet {
  const density = densityFor(quality);
  const rand = mulberry(2027);
  const out = newParts();
  pathRibbon(out);

  const n = Math.round(34 * density);
  const caps = ['#ff8a1f', '#7c4dff', '#ff7bb8', '#8fe3c0', '#ffd24a'];
  for (let i = 0; i < n; i++) {
    const t = rand();
    const idx = Math.min(STATIONS.length - 2, Math.floor(t * (STATIONS.length - 1)));
    const a = STATIONS[idx];
    const b = STATIONS[idx + 1];
    const along = rand();
    const side = (rand() - 0.5) * 7;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const x = a.x + dx * along + nx * side;
    const z = a.z + dz * along + nz * side;
    if (Math.abs(side) < 1.6) continue; // keep the path itself clear
    // a mushroom ring: one tall "parent" with two or three small ones clustered at its foot, more varied than a lone cap
    const s = 0.55 + rand() * 0.9;
    mushroom(x, z, s, caps[i % caps.length], out, gladeGround);
    if (rand() > 0.5) {
      const ang = rand() * Math.PI * 2;
      mushroom(x + Math.cos(ang) * 0.4, z + Math.sin(ang) * 0.4, s * 0.45, caps[(i + 2) % caps.length], out, gladeGround);
    }
  }

  // a loose ring of trees around the whole glade, closing the horizon the way WonderWorld's forest closes its road
  const centre = STATIONS[2];
  const treeColors = ['#8a6be0', '#6fdcb0', '#ff8a1f', '#f08ac0', '#9b7bff', '#3fc0a0'];
  const nTrees = Math.round(26 * density);
  for (let i = 0; i < nTrees; i++) {
    const a = (i / nTrees) * Math.PI * 2 + rand() * 0.3;
    const r = 20 + rand() * 9;
    const x = centre.x + Math.cos(a) * r;
    const z = centre.z - 6 + Math.sin(a) * r;
    tree(x, z, 1.1 + rand() * 0.7, treeColors[i % treeColors.length], rand, out, gladeGround);
  }

  // flowers scattered along the path edges, close enough to see, cheap enough to not matter for the budget
  const flowerColors = ['#ffb3d1', '#ffd24a', '#b9a4ff', '#ffffff', '#8fe3c0'];
  const nFlowers = Math.round(60 * density);
  for (let i = 0; i < nFlowers; i++) {
    const t = rand();
    const idx = Math.min(STATIONS.length - 2, Math.floor(t * (STATIONS.length - 1)));
    const a = STATIONS[idx];
    const b = STATIONS[idx + 1];
    const along = rand();
    const side = (rand() - 0.5) * 5.5;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const x = a.x + dx * along + (-dz / len) * side;
    const z = a.z + dz * along + (dx / len) * side;
    if (Math.abs(side) < 1.3) continue;
    flower(x, z, flowerColors[i % flowerColors.length], out, gladeGround);
  }

  // a lamp post glowing warmly beside each station, so every stop has its own pool of light at dusk
  STATIONS.forEach((s) => {
    const lx = s.x + Math.cos(s.signYaw + 1.1) * 2.6;
    const lz = s.z + Math.sin(s.signYaw + 1.1) * 2.6;
    lampPost(lx, lz, out, gladeGround(lx, lz), 2.0, 0.19);
  });

  const entrance = STATIONS[0];
  crystalArch(entrance.x - Math.sin(entrance.yaw) * 3.5, entrance.z - Math.cos(entrance.yaw) * 3.5, out);

  const grass = color('#8fe3c0');
  const deep = color('#4fae8e');
  const violet = color('#7c4dff');
  const sand = color('#f6e3b0');
  const dusk = color('#6a4ec0');
  const high = quality === 'high';
  const terrain = buildTerrain({
    size: [100, 100],
    center: [STATIONS[2].x, STATIONS[2].z - 2],
    seg: high ? [110, 110] : [70, 70],
    height: gladeGround,
    colour: (x, y, z, c) => {
      const d = Math.hypot(x - STATIONS[2].x, z - STATIONS[2].z);
      c.copy(grass).lerp(deep, Math.min(1, d / 26));
      c.lerp(dusk, Math.max(0, Math.min(1, (d - 24) / 14)) * 0.6); // the glade's green fades to a dusky violet toward the ring of trees
      c.lerp(violet, Math.max(0, Math.min(1, (y - 0.3) / 1.2)) * 0.35);
      const path = STATIONS.some((s) => Math.hypot(x - s.x, z - s.z) < 2.6);
      if (path) c.lerp(sand, 0.3);
      // a fine, higher-frequency ripple on top of the broad gradient, so the ground reads as textured grass up close
      const n2 = Math.sin(x * 0.6) * Math.sin(z * 0.55);
      const n3 = Math.sin(x * 2.3 + 1.7) * Math.sin(z * 2.1 - 0.4);
      c.offsetHSL(0, 0, n2 * 0.02 + n3 * 0.012);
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

/** Fireflies spawn around the whole glade, low over the ground, like WonderWorld's village. */
export const gladeFireflySpawn = (rand: () => number): V3 => {
  const c = STATIONS[2];
  const a = rand() * Math.PI * 2;
  const r = rand() * 24;
  const x = c.x + Math.cos(a) * r;
  const z = c.z + Math.sin(a) * r;
  return [x, gladeGround(x, z) + 0.5 + rand() * 3, z];
};
