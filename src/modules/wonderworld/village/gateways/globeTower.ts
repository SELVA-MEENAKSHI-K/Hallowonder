import * as THREE from 'three';
import { flat, paint } from '@/three/world/geom';
import { color, lampPost } from '@/three/kit/builders';
import { archDoor, ball, bulb, cone, cyl, lit, moving, newLParts, torus, type LParts, box } from './trim';

/** A globe painted with oceans, green and golden continents and white ice caps, by latitude and longitude. */
function globeGeometry(r: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, 36, 24);
  const ocean = color('#4aa8ff');
  const deep = color('#2a6fd8');
  const green = color('#7be0a0');
  const gold = color('#ffd24a');
  const ice = color('#ffffff');
  paint(g, (x, y, z, c) => {
    const lon = Math.atan2(z, x);
    const lat = Math.asin(Math.max(-1, Math.min(1, y / r)));
    const n = Math.sin(lon * 2 + 1) * Math.cos(lat * 3) + Math.sin(lon * 5 - lat * 2) * 0.5 + Math.cos(lat * 7 + lon) * 0.25;
    c.copy(ocean).lerp(deep, 0.5 + 0.5 * Math.sin(lat * 4));
    if (n > 0.35) c.copy(n > 0.95 ? gold : green);
    if (Math.abs(lat) > 1.18) c.copy(ice);
  });
  return g;
}

/**
 * 04 Dreamland Explorer: the Globe Tower. A tall lavender observatory with arched windows, a balcony and, in an open pillared
 * dome at the top, a glass globe on a golden stand that spins faster when the tower wakes. A small telescope stands outside.
 */
export function buildGlobeTower(): LParts {
  const p = newLParts([0, 7.9, 0], [0, 0, 3.0], '#a8d0ff');
  const stone = '#d6e4ff';
  const lav = '#b9a4ff';
  const gold = '#ffd24a';

  cyl(p, [2.7, 2.9], 0.4, [0, 0.2, 0], '#cdbfe8', 24);
  cyl(p, [1.55, 1.95], 6.3, [0, 3.55, 0], stone, 24);
  [0.95, 2.9, 4.8].forEach((y, i) => cyl(p, [1.78 - i * 0.07, 1.78 - i * 0.07], 0.16, [0, y, 0], lav, 24));
  archDoor(p, [0, 0.4, 1.66], 1.05, 1.9, '#8a7fb8', '#bcd8ff', 1.7);
  [2.35, 4.15].forEach((y, i) => archDoor(p, [0, y, 1.5 - i * 0.07], 0.62, 1.15, '#8a7fb8', '#ffe9a0', 1.8, false));
  // stairs up to the door
  box(p, [1.8, 0.18, 0.7], [0, 0.45, 2.5], '#e1d6f5');
  box(p, [1.4, 0.18, 0.55], [0, 0.63, 2.4], '#d6caf0');

  // balcony and observatory
  cyl(p, [2.45, 2.45], 0.2, [0, 6.7, 0], '#e8dcc8', 24);
  torus(p, 2.35, 0.07, [0, 7.65, 0], '#e8dcc8', [Math.PI / 2, 0, 0], Math.PI * 2, 28);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    cyl(p, [0.045, 0.045], 0.95, [Math.sin(a) * 2.35, 7.15, Math.cos(a) * 2.35], '#e8dcc8', 5);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    cyl(p, [0.13, 0.15], 2.7, [Math.sin(a) * 2.0, 8.1, Math.cos(a) * 2.0], '#f2ecff', 8);
  }
  const dome = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const lc = color(lav);
  paint(dome, (_x, y, _z, c) => c.copy(lc).multiplyScalar(0.8 + 0.35 * y));
  p.solid.push(dome.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0, 9.45, 0), new THREE.Quaternion(), new THREE.Vector3(2.55, 1.5, 2.55))));
  torus(p, 2.4, 0.1, [0, 9.45, 0], gold, [Math.PI / 2, 0, 0], Math.PI * 2, 28);
  lit(p, new THREE.OctahedronGeometry(0.28, 0), [0, 11.1, 0], gold, 2.3, [1, 1.4, 1]);
  cyl(p, [0.03, 0.03], 0.8, [0, 10.8, 0], gold, 5);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    bulb(p, [Math.sin(a) * 2.5, 6.9, Math.cos(a) * 2.5], i % 2 ? '#ffe9a0' : '#bcd8ff', 0.08, 2.1);
  }

  // the stand and meridian ring; the globe itself is the moving part
  cyl(p, [0.2, 0.55], 1.0, [0, 7.2, 0], gold, 10);
  torus(p, 1.42, 0.05, [0, 7.95, 0], gold, [0.1, 0.5, 0.4], Math.PI * 2, 32);
  moving(p, globeGeometry(1.15), [0, 7.9, 0], 1, [0.35, 0, 0.4]);

  // a telescope on a tripod
  cyl(p, [0.22, 0.17], 1.9, [3.15, 1.9, 1.5], '#ffd24a', 10, [0.95, 0.5, 0]);
  cyl(p, [0.3, 0.3], 0.18, [3.55, 2.65, 0.9], '#8a7fb8', 10, [0.95, 0.5, 0]);
  [0, 2.1, 4.2].forEach((a) => cyl(p, [0.04, 0.05], 1.4, [3.0 + Math.sin(a) * 0.35, 0.7, 1.5 + Math.cos(a) * 0.35], '#6a5a8a', 5, [Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22]));
  ball(p, 0.4, [2.9, 0.4, 3.0], '#8fe3c0', [1, 0.8, 1]);
  [-1, 1].forEach((s) => lampPost(s * 2.1, 3.7, p));
  cone(p, 0.5, 0.9, [-3.0, 0.45, 2.4], '#6fdcb0', 6);
  p.blobs.push({ x: 0, z: 0, r: 3.4 });
  return p;
}
