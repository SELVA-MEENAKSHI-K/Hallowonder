import * as THREE from 'three';
import { bladeGeometry, flat } from '@/three/world/geom';
import { lampPost, patchPumpkin } from '@/three/kit/builders';
import { archDoor, archSlab, ball, bulb, cyl, lit, moving, newLParts, picketFence, ribbedBall, torus, vine, type LParts } from './trim';

/**
 * 03 PumpkinFamilies: the Pumpkin Cottage. A huge ribbed pumpkin lived in, with a curly vine for a roof ornament,
 * a cream porch, round windows and a brick chimney. Soft smoke puffs up from the chimney and warms up when it wakes.
 */
export function buildPumpkinCottage(): LParts {
  const p = newLParts([1.45, 6.3, -0.6], [0, 0, 4.2], '#ffb060');
  const cream = '#fff0d8';

  p.solid.push(ribbedBall(3.0, 2.4, 3.0, 10, 0.075, '#ffa53a', '#d4580c', 44).translate(0, 2.5, 0));
  // stem and vine
  cyl(p, [0.36, 0.55], 1.25, [0, 5.25, 0], '#7d9a3c', 10, [0, 0, 0.14]);
  vine(p, [0.5, 5.55, 0], '#58b05a', 1.15);
  // leaves around the foot
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    p.solid.push(
      bladeGeometry(1.5, 0.85, 0.5, '#3f9a4a', '#8fd25a')
        .rotateZ(1.05)
        .rotateY(a + Math.PI / 2)
        .translate(Math.sin(a) * 2.7, 0.1, Math.cos(a) * 2.7),
    );
  }

  // the porch: a cream arch that pokes out of the pumpkin, with a glowing doorway
  p.solid.push(flat(archSlab(2.1, 2.7, 0.95), cream).translate(0, 0.05, 2.3));
  archDoor(p, [0, 0.05, 3.1], 1.2, 2.05, '#c98a52', '#ffd48a', 1.7);
  // round windows with warm light
  [-1.8, 1.8].forEach((x) => {
    lit(p, new THREE.SphereGeometry(1, 14, 10), [x, 3.0, 2.26], '#ffe0a0', 1.7, [0.5, 0.5, 0.16]);
    torus(p, 0.52, 0.075, [x, 3.0, 2.38], cream, [0, 0, 0], Math.PI * 2, 20);
  });
  // porch lantern
  bulb(p, [1.05, 2.25, 3.35], '#ffe9a0', 0.13, 2.3);

  // chimney
  cyl(p, [0.4, 0.46], 2.4, [1.45, 4.75, -0.6], '#b07a6a', 10);
  torus(p, 0.44, 0.09, [1.45, 5.98, -0.6], '#8a5a52', [Math.PI / 2, 0, 0], Math.PI * 2, 12);

  // garden: picket fence in two arcs either side of the path, pumpkins and lamps
  picketFence(p, [0, 0, 0], 5.3, -1.25, -0.28, 8, cream);
  picketFence(p, [0, 0, 0], 5.3, 0.28, 1.25, 8, cream);
  const ground = () => 0;
  patchPumpkin(-3.9, 3.0, 0.62, '#ffb35c', p, ground);
  patchPumpkin(-4.5, 2.2, 0.42, '#ffe3b0', p, ground);
  patchPumpkin(4.0, 2.7, 0.55, '#ff8a1f', p, ground);
  patchPumpkin(3.3, 3.6, 0.38, '#ffd24a', p, ground);
  [-1, 1].forEach((s) => lampPost(s * 2.2, 4.6, p));
  p.blobs.push({ x: 0, z: 0, r: 3.8 });

  // chimney smoke: three soft puffs
  const puff = (r: number, y: number, hex: string) => moving(p, flat(new THREE.SphereGeometry(r, 10, 8), hex), [1.45, y, -0.6]);
  puff(0.4, 6.3, '#fff4e8');
  puff(0.32, 6.78, '#ffeedd');
  puff(0.25, 7.2, '#ffe6d0');
  return p;
}
