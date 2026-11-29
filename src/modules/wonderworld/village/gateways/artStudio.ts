import * as THREE from 'three';
import { flat, paint } from '@/three/world/geom';
import { color } from '@/three/kit/builders';
import { ball, box, cone, cyl, gableSlab, lit, moving, newLParts, roundWindow, torus, type LParts } from './trim';

/**
 * 06 Imagination Studio: the Art Studio. A lavender barn splashed with paint, a mint pitched roof, big barn doors with a glowing light inside,
 * a rainbow arch, a giant easel with a sunset painting, and floating brushes that bob and turn when it wakes.
 */
export function buildArtStudio(): LParts {
  const p = newLParts([3.3, 5.4, 3.4], [0, 0, 4.4], '#c8b4ff');
  const lav = '#b9a4ff';
  const mint = '#8fe3c0';
  const white = '#fff8ee';

  box(p, [6.4, 0.3, 5.0], [0, 0.15, 0], '#cdbfe8');
  box(p, [6.0, 3.6, 4.6], [0, 2.1, 0], lav);
  [-2.5, -1.25, 1.25, 2.5].forEach((x) => box(p, [0.12, 3.5, 0.08], [x, 2.1, 2.32], '#cfc0ff'));
  // pitched roof with overhang, gable ends, and a ridge cap
  [-1, 1].forEach((s) => box(p, [3.9, 0.22, 5.3], [s * 1.55, 4.95, 0], mint, [0, 0, -s * 0.6]));
  box(p, [0.5, 0.18, 5.4], [0, 5.88, 0], '#6fdcb0');
  p.solid.push(flat(gableSlab(6.0, 2.25, 0.2), lav).translate(0, 3.9, 2.2));
  p.solid.push(flat(gableSlab(6.0, 2.25, 0.2), lav).translate(0, 3.9, -2.4));
  roundWindow(p, [0, 4.6, 2.46], 0.52, white, '#ffe9a0', 1.6);

  // big barn doors with a glowing light inside and white braces
  box(p, [2.9, 2.8, 0.12], [0, 1.7, 2.33], white);
  lit(p, new THREE.BoxGeometry(2.5, 2.4, 0.06), [0, 1.7, 2.36], '#b8ffe8', 1.35);
  box(p, [0.1, 2.7, 0.14], [0, 1.7, 2.42], white);
  box(p, [3.0, 0.1, 0.14], [0, 0.4 + 2.55, 2.42], white);
  [-1, 1].forEach((s) => box(p, [0.09, 3.0, 0.14], [s * 0.62, 1.7, 2.44], white, [0, 0, s * 0.78]));

  // paint splashes and drips on the walls
  const splashes: [number, number, number, string][] = [
    [-2.2, 3.0, 0.5, '#ff7eb6'],
    [2.3, 2.9, 0.42, '#ffd24a'],
    [-2.3, 1.2, 0.36, '#6cc4ff'],
    [2.2, 1.35, 0.5, '#8fe3c0'],
    [-1.2, 3.35, 0.26, '#ffd24a'],
    [1.25, 3.4, 0.3, '#ff7eb6'],
  ];
  splashes.forEach(([x, y, r, hex]) => {
    p.solid.push(flat(new THREE.CircleGeometry(r, 9), hex).translate(x, y, 2.32));
    box(p, [r * 0.28, r * 1.4, 0.04], [x + r * 0.2, y - r * 1.1, 2.33], hex);
  });

  // rainbow arch beside the barn
  ['#ff7eb6', '#ff9a3c', '#ffd24a', '#8fe3c0', '#6cc4ff'].forEach((hex, i) => lit(p, new THREE.TorusGeometry(2.2 - i * 0.2, 0.09, 6, 30, Math.PI), [-5.2, 0.15, 1.4], hex, 1.25));

  // the easel with a sunset painting
  [-1, 1].forEach((s) => cyl(p, [0.07, 0.09], 4.1, [4.8 + s * 0.95, 2.0, 1.45], '#a8693f', 6, [0.08, 0, -s * 0.12]));
  cyl(p, [0.07, 0.09], 3.9, [4.8, 1.9, 0.6], '#a8693f', 6, [-0.22, 0, 0]);
  box(p, [2.7, 2.15, 0.14], [4.8, 2.9, 1.5], white);
  const art = new THREE.PlaneGeometry(2.4, 1.85, 6, 5);
  const top = color('#6a3ab8');
  const mid = color('#ff7eb6');
  const low = color('#ffb070');
  paint(art, (_x, y, _z, c) => {
    const t = (y + 0.925) / 1.85;
    c.copy(low).lerp(mid, Math.min(1, t * 1.6)).lerp(top, Math.max(0, t * 1.6 - 0.6));
    c.multiplyScalar(1.15);
  });
  p.glow.push(art.translate(4.8, 2.9, 1.6));
  lit(p, new THREE.CircleGeometry(0.34, 14), [4.4, 2.75, 1.61], '#fff0b0', 1.6);
  p.solid.push(flat(new THREE.ConeGeometry(0.9, 0.7, 4), '#4aa06a').translate(5.3, 2.35, 1.58));
  // palette on a stool
  cyl(p, [0.55, 0.55], 0.1, [-4.4, 1.0, 3.2], '#e8c89a', 14);
  cyl(p, [0.06, 0.06], 1.0, [-4.4, 0.5, 3.2], '#a8693f', 5);
  ['#ff7eb6', '#ffd24a', '#6cc4ff', '#8fe3c0'].forEach((hex, i) => ball(p, 0.1, [-4.4 + Math.cos(i * 1.6) * 0.33, 1.1, 3.2 + Math.sin(i * 1.6) * 0.33], hex, [1, 0.6, 1], 7));
  p.blobs.push({ x: 0, z: 0, r: 4.4 }, { x: 4.8, z: 1.4, r: 1.8 });

  // floating brushes (moving)
  [
    { dx: 0, dy: 0, hex: '#ff7eb6', rot: 0.5 },
    { dx: 0.9, dy: 0.6, hex: '#ffd24a', rot: -0.4 },
    { dx: -0.8, dy: 0.9, hex: '#6cc4ff', rot: 0.9 },
  ].forEach((b) => {
    const x = 3.3 + b.dx;
    const y = 5.4 + b.dy;
    moving(p, flat(new THREE.CylinderGeometry(0.07, 0.07, 1.0, 6), '#e8c89a'), [x, y, 3.4], 1, [0, 0, b.rot]);
    moving(p, flat(new THREE.ConeGeometry(0.2, 0.62, 8), b.hex), [x - Math.sin(b.rot) * 0.78, y + Math.cos(b.rot) * 0.78, 3.4], 1, [0, 0, b.rot]);
    moving(p, flat(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 8), '#c8c8d8'), [x - Math.sin(b.rot) * 0.5, y + Math.cos(b.rot) * 0.5, 3.4], 1, [0, 0, b.rot]);
  });
  cone(p, 0.5, 0.8, [3.4, 0.4, 3.9], '#6fdcb0', 6);
  torus(p, 0.2, 0.04, [3.4, 0.9, 3.9], '#ffd24a', [Math.PI / 2, 0, 0], Math.PI * 2, 10);
  return p;
}
