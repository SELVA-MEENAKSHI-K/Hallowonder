import { pathX } from '@/lib/terrain';
import { seeded } from '@/lib/id';

/** Pure, deterministic placement of everything in the homepage world. No three.js here, so it is unit-tested. */
export interface PumpkinSpec { x: number; z: number; s: number; color: string; yaw: number; phase: number }
export interface TreeSpec { x: number; z: number; s: number; color: string; phase: number }
export interface LampSpec { x: number; z: number; color: string; phase: number }
export interface HouseSpec { x: number; z: number; style: string; wall: string; roof: string; yaw: number; scale: number }

const PUMPKIN_COLORS = ['#ff8a1f', '#ffb35c', '#ffd24a', '#ff9bd8', '#b9a4ff', '#ff6b35'];
const TREE_COLORS = ['#9b7bff', '#ff9bd0', '#7be0c0', '#ffb35c', '#b9a4ff', '#ff8fb8'];
const LAMP_COLORS = ['#ffbf70', '#ffd9a0', '#ff9bd0', '#ffc27a'];

const HOUSES: HouseSpec[] = [
  { x: 0, z: -3, style: 'cottage', wall: '#ffb3d1', roof: '#7c4dff', yaw: 0.6, scale: 1.7 },
  { x: 0, z: -9, style: 'pumpkin-cottage', wall: '#ffd24a', roof: '#ff8a1f', yaw: -0.7, scale: 1.8 },
  { x: 0, z: -14, style: 'tower', wall: '#b9a4ff', roof: '#ff7bb8', yaw: 0.5, scale: 1.7 },
  { x: 0, z: 3, style: 'mushroom', wall: '#8fe3c0', roof: '#7c4dff', yaw: -0.6, scale: 1.7 },
  { x: 0, z: -7, style: 'cottage', wall: '#8ecbff', roof: '#ff8a1f', yaw: 0.7, scale: 1.5 },
];
// houses mostly stand on the right of the path so the text column on the left never sits on top of them
const HOUSE_SIDE = [1, 1, 1, -1, 1];
const HOUSE_OFFSET = [8, 8.6, 9.5, 13, 17.5];

export function buildLayout(density: number) {
  const r = seeded(2024);

  const houses = HOUSES.slice(0, Math.max(3, Math.round(HOUSES.length * Math.min(1, density + 0.2)))).map((h, i) => ({
    ...h,
    x: pathX(h.z) + HOUSE_SIDE[i] * HOUSE_OFFSET[i],
  }));

  const pumpkins: PumpkinSpec[] = [];
  const nP = Math.round(30 * density);
  for (let i = 0; i < nP; i++) {
    const z = 15 - r() * 34;
    const side = r() < 0.4 ? -1 : 1;
    const off = 2.8 + r() * (r() < 0.7 ? 6 : 13);
    pumpkins.push({ x: pathX(z) + side * off, z, s: 0.4 + r() * 0.55, color: PUMPKIN_COLORS[i % PUMPKIN_COLORS.length], yaw: (r() - 0.5) * 1.4 - side * 0.5, phase: r() * 6.3 });
  }
  // big friendly foreground pumpkins that frame the shot
  pumpkins.push({ x: pathX(12) + 7.2, z: 12, s: 1.05, color: '#ff8a1f', yaw: -0.5, phase: 1.1 });
  pumpkins.push({ x: pathX(9) + 5.6, z: 9, s: 0.8, color: '#ffb35c', yaw: -0.3, phase: 2.2 });

  const trees: TreeSpec[] = [];
  const nT = Math.round(32 * density);
  for (let tries = 0; trees.length < nT && tries < nT * 12; tries++) {
    const z = 17 - r() * 52;
    const side = r() < 0.5 ? -1 : 1;
    const x = pathX(z) + side * (6.5 + r() * 17);
    if (houses.some((h) => Math.hypot(h.x - x, h.z - z) < 5.5)) continue;
    trees.push({ x, z, s: 1.1 + r() * 1.2, color: TREE_COLORS[trees.length % TREE_COLORS.length], phase: r() * 6.3 });
  }
  trees.push({ x: pathX(14) + 11, z: 14, s: 2.2, color: '#9b7bff', phase: 0.4 }); // framing trees near the camera
  trees.push({ x: pathX(12) - 13, z: 12, s: 2, color: '#ff9bd0', phase: 1.7 });

  const lamps: LampSpec[] = [];
  const step = density >= 0.9 ? 4 : 6;
  for (let z = 8, i = 0; z > -17; z -= step, i++) // none close to the camera, where one bulb would fill the screen
    for (const side of [-1, 1]) lamps.push({ x: pathX(z) + side * 1.95, z: z - (side > 0 ? 1.2 : 0), color: LAMP_COLORS[(i + (side > 0 ? 1 : 0)) % LAMP_COLORS.length], phase: i * 1.3 + (side > 0 ? 0.7 : 0) });

  return { houses, pumpkins, trees, lamps };
}
