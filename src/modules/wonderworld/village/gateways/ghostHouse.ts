import * as THREE from 'three';
import { flat, paint } from '@/three/world/geom';
import { color, lampPost } from '@/three/kit/builders';
import { archDoor, ball, bulb, cone, cyl, lit, moving, newLParts, type LParts } from './trim';

/**
 * 02 HappyHaunts: the Ghost House. A round white cottage whose front is a friendly face: two glowing eyes and a doorway for a mouth,
 * a scalloped mint roof like a ghost's sheet, and a little ghost weathervane that spins faster when the house wakes.
 */
export function buildGhostHouse(): LParts {
  const p = newLParts([0, 7.4, 0], [0, 0, 3.8], '#a8ffd8');
  const white = '#f6fbff';
  const mint = '#8fe3c0';
  const pink = '#ffb3d1';

  cyl(p, [2.95, 3.1], 0.3, [0, 0.15, 0], '#cdbfe8', 24);
  cyl(p, [2.35, 2.55], 3.45, [0, 2.0, 0], white, 24);
  cyl(p, [2.62, 2.62], 0.2, [0, 0.75, 0], mint, 24);
  cyl(p, [2.5, 2.5], 0.22, [0, 3.45, 0], pink, 24);
  cyl(p, [2.45, 2.45], 0.12, [0, 1.8, 0], '#e3f5ee', 24);

  // the sheet: a dome with a scalloped hem
  const dome = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const m1 = color(mint);
  paint(dome, (_x, y, _z, c) => c.copy(m1).multiplyScalar(0.8 + 0.3 * y));
  p.solid.push(dome.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0, 3.6, 0), new THREE.Quaternion(), new THREE.Vector3(2.8, 2.1, 2.8))));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ball(p, 0.46, [Math.sin(a) * 2.62, 3.6, Math.cos(a) * 2.62], i % 2 ? '#b8f0d8' : mint, [1, 1.15, 1], 10);
  }
  cone(p, 0.28, 1.1, [0, 6.35, 0], pink, 10);
  lit(p, new THREE.OctahedronGeometry(0.3, 0), [0, 7.0, 0], '#ffd24a', 2.2, [1, 1.3, 1]);

  // the face: two eyes with dark pupils, a doorway for a mouth, pink cheeks
  [-0.95, 0.95].forEach((x) => {
    lit(p, new THREE.SphereGeometry(1, 14, 10), [x, 3.0, 2.28], '#c8ffe8', 1.6, [0.34, 0.5, 0.12]);
    p.solid.push(flat(new THREE.SphereGeometry(1, 10, 8), '#3a2a6c').applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x + 0.04, 2.95, 2.36), new THREE.Quaternion(), new THREE.Vector3(0.17, 0.26, 0.08))));
    ball(p, 0.22, [x * 1.7, 2.45, 2.0], pink, [1, 0.7, 0.4], 8);
  });
  archDoor(p, [0, 0.3, 2.36], 1.4, 2.3, pink, '#a8ffd8', 1.7);
  // steps, flower beds and bushes
  cyl(p, [1.3, 1.5], 0.16, [0, 0.38, 3.15], '#e1d6f5', 14);
  [-1, 1].forEach((s) => {
    ball(p, 0.62, [s * 2.4, 0.5, 2.5], '#6fdcb0', [1, 0.85, 1]);
    ball(p, 0.42, [s * 2.95, 0.38, 1.7], '#8fe3c0', [1, 0.85, 1]);
    for (let k = 0; k < 4; k++) bulb(p, [s * (2.2 + k * 0.17), 0.95 + (k % 2) * 0.12, 2.8 + (k % 2) * 0.15], ['#ffb3d1', '#ffd24a', '#ffffff', '#b9a4ff'][k], 0.09, 1.6);
  });
  [-1, 1].forEach((s) => lampPost(s * 1.9, 3.5, p));
  p.blobs.push({ x: 0, z: 0, r: 3.6 });

  // the weathervane: a pole and, moving, a little ghost
  cyl(p, [0.05, 0.05], 1.3, [0, 7.1, 0], '#8a7fb8', 6);
  const ghost = flat(new THREE.SphereGeometry(0.34, 12, 10), '#ffffff');
  moving(p, ghost, [0, 7.55, 0]);
  moving(p, flat(new THREE.ConeGeometry(0.34, 0.55, 12), '#ffffff'), [0, 7.2, 0], 1, [Math.PI, 0, 0]);
  moving(p, flat(new THREE.SphereGeometry(0.06, 6, 5), '#3a2a6c'), [0.12, 7.6, 0.28]);
  moving(p, flat(new THREE.SphereGeometry(0.06, 6, 5), '#3a2a6c'), [-0.12, 7.6, 0.28]);
  moving(p, flat(new THREE.BoxGeometry(0.8, 0.05, 0.05), '#8fe3c0'), [0, 7.55, -0.1]);
  return p;
}
