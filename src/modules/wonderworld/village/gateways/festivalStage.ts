import * as THREE from 'three';
import { flat, paint } from '@/three/world/geom';
import { color } from '@/three/kit/builders';
import { ball, box, buntingFlags, bulb, cyl, lit, moving, newLParts, type LParts } from './trim';

/**
 * 08 WonderFest: the Festival Stage. A raised wooden stage under a glowing shell, framed by magenta pillars, velvet curtains and a golden
 * star, with a marquee of light bulbs, floating lanterns and bunting that flutters harder when it wakes.
 */
export function buildFestivalStage(): LParts {
  const p = newLParts([0, 5.2, 2.2], [0, 0, 5.4], '#ff9ad0');
  const magenta = '#e8457d';
  const orange = '#ff8a1f';
  const gold = '#ffd24a';

  // platform and steps
  box(p, [8.0, 0.9, 5.4], [0, 0.45, 0], orange);
  box(p, [8.2, 0.2, 5.6], [0, 0.85, 0], magenta);
  box(p, [8.2, 0.14, 5.6], [0, 0.08, 0], '#b8527a');
  [0.18, 0.55].forEach((y, i) => box(p, [2.8 - i * 0.5, 0.36, 1.0 - i * 0.2], [0, y, 3.3 + i * -0.25], '#ffb070'));
  box(p, [8.0, 0.1, 5.4], [0, 0.96, 0], '#ffd9a8');

  // the shell: a quarter dome open to the front, magenta outside and glowing inside
  const shell = new THREE.SphereGeometry(1, 28, 14, Math.PI, Math.PI, 0, Math.PI / 2);
  const outer = color('#ff5fa8');
  paint(shell, (_x, y, _z, c) => c.copy(outer).multiplyScalar(0.8 + 0.3 * y));
  p.solid.push(shell.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0, 1.0, -0.3), new THREE.Quaternion(), new THREE.Vector3(3.9, 4.4, 3.2))));
  const inner = new THREE.SphereGeometry(1, 28, 14, Math.PI, Math.PI, 0, Math.PI / 2);
  const o1 = color('#ffd9a8');
  const o2 = color('#ff7eb6');
  paint(inner, (_x, y, _z, c) => c.copy(o2).lerp(o1, 1 - y).multiplyScalar(1.1));
  p.glow.push(inner.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0, 1.0, -0.2), new THREE.Quaternion(), new THREE.Vector3(3.75, 4.25, 3.05))));
  // proscenium: pillars, beam, marquee bulbs, star
  [-4.1, 4.1].forEach((x) => {
    cyl(p, [0.38, 0.45], 5.6, [x, 3.7, 2.4], magenta, 10);
    ball(p, 0.5, [x, 6.65, 2.4], gold, 1, 10);
    cyl(p, [0.5, 0.5], 0.2, [x, 1.1, 2.4], gold, 10);
  });
  box(p, [8.9, 0.55, 0.6], [0, 6.0, 2.4], magenta);
  box(p, [8.9, 0.14, 0.7], [0, 6.36, 2.4], gold);
  for (let i = 0; i < 15; i++) bulb(p, [-3.9 + i * 0.557, 6.0, 2.78], i % 2 ? '#ffe9a0' : '#ffb3d1', 0.1, 2.0);
  lit(p, new THREE.OctahedronGeometry(0.55, 0), [0, 7.1, 2.4], gold, 2.0, [1, 1.4, 1]);
  [-1.5, 1.5].forEach((x) => lit(p, new THREE.OctahedronGeometry(0.28, 0), [x, 6.85, 2.4], '#ffb3d1', 1.9, [1, 1.4, 1]));
  // curtains: three folds each side
  [-1, 1].forEach((s) => {
    for (let k = 0; k < 3; k++) box(p, [0.55, 4.8, 0.3], [s * (3.2 + k * 0.5), 3.5, 2.2 - k * 0.05], k % 2 ? '#d9366f' : '#b8285a', [0, 0, s * 0.02 * (k + 1)]);
  });
  // a drum, speakers and a keyboard on stage
  cyl(p, [0.75, 0.75], 0.7, [-2.2, 1.4, 0.5], magenta, 16);
  cyl(p, [0.8, 0.8], 0.1, [-2.2, 1.78, 0.5], gold, 16);
  cyl(p, [0.8, 0.8], 0.1, [-2.2, 1.02, 0.5], gold, 16);
  [-3.3, 3.3].forEach((x) => box(p, [0.9, 1.5, 0.8], [x, 1.7, 0.5], '#5b3d7a'));
  box(p, [1.6, 0.22, 0.6], [2.0, 1.5, 0.6], '#fff3e0');
  p.blobs.push({ x: 0, z: 0, r: 5.2 });

  // floating lanterns above the stage
  [
    [-2.6, 8.4, 0.2, '#ff9ad0'],
    [2.4, 8.9, 0.4, '#ffd24a'],
    [0.2, 9.4, -0.4, '#ff9a3c'],
    [-4.8, 7.6, 1.8, '#b9a4ff'],
    [4.9, 7.9, 1.6, '#8fe3c0'],
  ].forEach(([x, y, z, hex]) => lit(p, new THREE.SphereGeometry(0.34, 10, 8), [x as number, y as number, z as number], hex as string, 1.7, [1, 1.25, 1]));

  // bunting (moving): from the pillar tops out to two poles
  cyl(p, [0.06, 0.06], 4.6, [-7.0, 2.3, 4.2], '#8a5a3a', 6);
  cyl(p, [0.06, 0.06], 4.6, [7.0, 2.3, 4.2], '#8a5a3a', 6);
  const cols = ['#ff7eb6', '#ffd24a', '#8fe3c0', '#6cc4ff', '#ff9a3c'];
  [
    [[-4.1, 6.4, 2.4], [-7.0, 4.5, 4.2]],
    [[4.1, 6.4, 2.4], [7.0, 4.5, 4.2]],
    [[-7.0, 4.5, 4.2], [7.0, 4.5, 4.2]],
  ].forEach(([a, b]) => buntingFlags(a as [number, number, number], b as [number, number, number], 10, 0.9, cols, 0.3).forEach((g) => p.anim.push(g.translate(-p.pivot[0], -p.pivot[1], -p.pivot[2]))));
  moving(p, flat(new THREE.SphereGeometry(0.1, 6, 5), gold), [-7.0, 4.65, 4.2]);
  moving(p, flat(new THREE.SphereGeometry(0.1, 6, 5), gold), [7.0, 4.65, 4.2]);
  return p;
}
