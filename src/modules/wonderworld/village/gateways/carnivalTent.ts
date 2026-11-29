import * as THREE from 'three';
import { flat } from '@/three/world/geom';
import { archDoor, ball, box, bulb, cone, cyl, lit, moving, newLParts, stringLights, stripedRound, type LParts } from './trim';

/**
 * 05 Kindness Carnival: the Carnival Tent. A big pink and cream striped tent with a scalloped edge, a gold pennant, strings of light
 * running down from the peak, a curtained glowing doorway and a little ticket booth. Balloons tied beside it bob when it wakes.
 */
export function buildCarnivalTent(): LParts {
  const p = newLParts([4.5, 0, 2.3], [0, 0, 4.6], '#ffb0c8');
  const pink = '#ff7eb6';
  const cream = '#fff3e0';
  const gold = '#ffd24a';

  cyl(p, [3.9, 4.1], 0.3, [0, 0.15, 0], '#e8b86a', 28);
  p.solid.push(stripedRound(new THREE.CylinderGeometry(3.1, 3.2, 2.5, 24, 1, true), 8, pink, cream).translate(0, 1.55, 0));
  p.solid.push(stripedRound(new THREE.ConeGeometry(3.6, 3.1, 24, 1, true), 8, pink, gold).translate(0, 4.35, 0));
  // scalloped valance
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ball(p, 0.4, [Math.sin(a) * 3.4, 2.75, Math.cos(a) * 3.4], i % 2 ? gold : pink, [1, 0.75, 0.55], 8);
  }
  // pole, pennant and star
  cyl(p, [0.06, 0.06], 1.4, [0, 6.6, 0], '#8a5a3a', 6);
  p.solid.push(flat(new THREE.CircleGeometry(0.5, 3), gold).rotateZ(Math.PI).translate(0.55, 7.0, 0));
  lit(p, new THREE.OctahedronGeometry(0.26, 0), [0, 7.45, 0], gold, 1.9, [1, 1.4, 1]);

  // entrance: glowing doorway between two striped curtains
  archDoor(p, [0, 0.3, 3.22], 1.7, 2.3, '#ffe0a0', '#ffc080', 1.7);
  [-1, 1].forEach((s) => {
    box(p, [0.55, 2.5, 0.14], [s * 1.35, 1.55, 3.3], s < 0 ? pink : cream, [0, 0, -s * 0.12]);
    box(p, [0.3, 2.4, 0.14], [s * 1.0, 1.6, 3.36], s < 0 ? cream : pink, [0, 0, -s * 0.1]);
  });
  // string lights from the peak to the eaves
  const colors = ['#ffe9a0', '#ff9bd0', '#a8ffd8', '#ffd24a'];
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.5;
    stringLights(p, [0, 6.4, 0], [Math.sin(a) * 3.55, 2.85, Math.cos(a) * 3.55], 7, 0.3, colors, 1.9);
  }

  // ticket booth
  box(p, [1.7, 2.3, 1.5], [-5.0, 1.15, 2.3], pink);
  cone(p, 1.4, 1.1, [-5.0, 2.85, 2.3], gold, 4, [0, Math.PI / 4, 0]);
  lit(p, new THREE.BoxGeometry(1.0, 0.7, 0.08), [-5.0, 1.55, 3.08], '#ffe0a0', 1.5);
  box(p, [1.9, 0.12, 0.7], [-5.0, 1.0, 3.2], '#fff3e0');
  bulb(p, [-5.0, 3.5, 2.3], gold, 0.14, 2.0);
  // balloon anchor and lamps
  box(p, [0.5, 0.4, 0.5], [4.5, 0.2, 2.3], '#8a5a3a');
  p.blobs.push({ x: 0, z: 0, r: 4.2 }, { x: -5.0, z: 2.3, r: 1.7 });

  // balloons (moving): three on strings
  [
    { x: 4.5, y: 3.4, hex: '#ff7eb6' },
    { x: 5.2, y: 3.9, hex: '#ffd24a' },
    { x: 3.9, y: 3.7, hex: '#8fe3c0' },
  ].forEach((b, i) => {
    moving(p, flat(new THREE.SphereGeometry(0.36, 14, 10), b.hex), [b.x, b.y, 2.3 + i * 0.1], [1, 1.2, 1]);
    moving(p, flat(new THREE.CylinderGeometry(0.012, 0.012, b.y - 0.5, 4), '#fff3e0'), [(b.x + 4.5) / 2, (b.y - 0.5) / 2 + 0.4, 2.3 + i * 0.1], 1);
  });
  return p;
}
