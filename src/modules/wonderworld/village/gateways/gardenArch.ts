import * as THREE from 'three';
import { flat, paint } from '@/three/world/geom';
import { color, mulberry } from '@/three/kit/builders';
import { archSlab, ball, box, cyl, lit, moving, newLParts, torus, type LParts } from './trim';

/** A sunflower on a stalk: a green stem, a brown middle and a ring of golden petals, turned to face the front. */
function sunflower(p: LParts, x: number, z: number, h: number, lean: number) {
  cyl(p, [0.05, 0.07], h, [x, h / 2, z], '#4aa06a', 6, [0, 0, lean]);
  const hx = x - Math.sin(lean) * (h / 2);
  const hy = h;
  p.solid.push(flat(new THREE.CylinderGeometry(0.34, 0.3, 0.14, 14), '#6b3d1a').rotateX(Math.PI / 2).translate(hx, hy, z + 0.05));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    p.solid.push(flat(new THREE.ConeGeometry(0.11, 0.42, 4), i % 2 ? '#ffd24a' : '#ffbf2a').rotateZ(a - Math.PI / 2).translate(hx + Math.cos(a) * 0.5, hy + Math.sin(a) * 0.5, z));
  }
  p.solid.push(flat(new THREE.BoxGeometry(0.5, 0.05, 0.3), '#4aa06a').rotateZ(0.5).translate(x + 0.2, h * 0.45, z));
}

/**
 * 07 Memory Garden: the Garden Arch. A great arch woven with vines and flowers, three sunflowers and raised beds, with a glowing garden
 * seen through the opening. Golden seeds drift upward and glow brighter when it wakes.
 */
export function buildGardenArch(): LParts {
  const p = newLParts([0, 1.2, 1.2], [0, 0, 4.4], '#fff0a8');
  const rand = mulberry(7007);
  const wood = '#8a6a4a';

  cyl(p, [3.8, 4.0], 0.3, [0, 0.15, 0], '#7fdca0', 24);
  // the glowing garden seen through the arch
  const portal = archSlab(4.2, 4.5, 0.05);
  const bottom = color('#a8ffd8');
  const topc = color('#ffe9a0');
  paint(portal, (_x, y, _z, c) => c.copy(bottom).lerp(topc, y / 4.5).multiplyScalar(0.72));
  p.glow.push(portal.translate(0, 0.3, -0.1));
  // pillars, arch and vines
  [-2.45, 2.45].forEach((x) => {
    cyl(p, [0.34, 0.4], 4.5, [x, 2.55, 0], wood, 10);
    const pts = Array.from({ length: 14 }, (_, i) => new THREE.Vector3(x + Math.cos(i * 0.9) * 0.42, 0.5 + i * 0.33, Math.sin(i * 0.9) * 0.42));
    p.solid.push(flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.05, 5), '#58b05a'));
  });
  torus(p, 2.45, 0.34, [0, 4.8, 0], wood, [0, 0, 0], Math.PI, 28);
  // foliage and flower heads along the arch and pillars
  const greens = ['#3f9a4a', '#58b05a', '#6fdcb0'];
  const blooms = ['#ff7eb6', '#ffd24a', '#ffffff', '#b9a4ff', '#ff9a3c'];
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * Math.PI;
    const x = Math.cos(a) * 2.45;
    const y = 4.8 + Math.sin(a) * 2.45;
    ball(p, 0.38 + rand() * 0.15, [x, y, (rand() - 0.5) * 0.3], greens[i % 3], 1, 7);
    if (i % 2 === 0) ball(p, 0.17 + rand() * 0.07, [x + (rand() - 0.5) * 0.3, y + 0.28 + rand() * 0.15, 0.3], blooms[i % 5], 1, 6);
  }
  [-2.45, 2.45].forEach((x, k) => {
    for (let i = 0; i < 9; i++) {
      ball(p, 0.3 + rand() * 0.1, [x + (rand() - 0.5) * 0.3, 0.8 + i * 0.5, (rand() - 0.5) * 0.4], greens[(i + k) % 3], 1, 7);
      ball(p, 0.15, [x + (rand() - 0.5) * 0.5, 0.9 + i * 0.5, 0.35], blooms[(i + k * 2) % 5], 1, 6);
    }
  });
  // a hanging lantern at the top of the arch
  cyl(p, [0.015, 0.015], 0.8, [0, 6.95, 0.1], '#5b3d7a', 4);
  lit(p, new THREE.SphereGeometry(0.28, 10, 8), [0, 6.35, 0.1], '#ffe9a0', 1.6, [1, 1.2, 1]);

  // stepping stones through the arch, raised beds, a bench and three sunflowers
  [0, 1, 2, 3].forEach((i) => p.solid.push(flat(new THREE.CylinderGeometry(0.5, 0.55, 0.1, 9), i % 2 ? '#e8dcc8' : '#d2c6f2').translate(Math.sin(i * 1.3) * 0.25, 0.32, 1.2 + i * 0.9)));
  [-1, 1].forEach((s) => {
    box(p, [2.6, 0.5, 1.2], [s * 3.5, 0.5, 2.3], wood);
    box(p, [2.4, 0.12, 1.0], [s * 3.5, 0.78, 2.3], '#5a3a2a');
    for (let i = 0; i < 6; i++) ball(p, 0.17, [s * 3.5 + (i - 2.5) * 0.4, 1.0, 2.3 + ((i % 2) - 0.5) * 0.4], blooms[(i + (s > 0 ? 2 : 0)) % 5], [1, 1.2, 1], 6);
  });
  box(p, [1.8, 0.14, 0.55], [-1.4, 0.6, 4.2], wood);
  [-2.2, -0.6].forEach((x) => box(p, [0.14, 0.5, 0.45], [x, 0.35, 4.2], wood));
  sunflower(p, -4.8, 0.8, 3.2, 0.06);
  sunflower(p, 4.9, 0.4, 3.7, -0.05);
  sunflower(p, 5.6, 1.9, 2.6, -0.08);
  p.blobs.push({ x: 0, z: 0, r: 4.3 });

  // glowing seeds drifting up (moving)
  for (let i = 0; i < 16; i++) {
    const hex = ['#ffe9a0', '#a8ffd8', '#fff3c0'][i % 3];
    const g = new THREE.SphereGeometry(0.07 + (i % 3) * 0.02, 6, 5);
    paint(g, (_x, _y, _z, c) => c.set(hex).multiplyScalar(1.6));
    moving(p, g, [(rand() - 0.5) * 6.5, 0.8 + rand() * 4.2, 0.6 + rand() * 3.4]);
  }
  return p;
}
