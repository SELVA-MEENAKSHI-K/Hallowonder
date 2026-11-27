import { pathX, terrainHeight } from '@/lib/terrain';
import { seeded } from '@/lib/id';
import type { LampSpec, PumpkinSpec, TreeSpec } from '../home/layout';
import type { RailKey } from '@/three/world/rail';

/** Pure, deterministic placement of the WonderWorld village. No three.js here, so it is unit-tested. */
export const GATE_COUNT = 7;
const GATE_Z0 = 4;
const GATE_STEP = 7.5;
const GATE_OFFSET = 5.4;

export interface GatePose {
  x: number;
  y: number;
  z: number;
  /** rotation about Y so the gate faces the path */
  yaw: number;
  side: -1 | 1;
}

/** Seven gates alternate left and right of the path, 7.5 units apart, each turned to face it. */
export function gatePose(i: number): GatePose {
  const z = GATE_Z0 - i * GATE_STEP;
  const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
  const x = pathX(z) + side * GATE_OFFSET;
  return { x, y: terrainHeight(x, z), z, yaw: Math.atan2(-side, 0.55), side };
}

export interface CottageSpec {
  x: number;
  z: number;
  yaw: number;
  scale: number;
  wall: string;
  roof: string;
}

const WALLS = ['#ffd9e6', '#ffe9b8', '#d9f5e8', '#e3dcff', '#cfe9ff', '#ffd8c2'];
const ROOFS = ['#7c4dff', '#ff8a1f', '#e8457d', '#3fa88a', '#5b6be8', '#c85f00'];
const PUMPKIN_COLORS = ['#ff8a1f', '#ffb35c', '#ffd24a', '#ff9bd8', '#b9a4ff', '#ff6b35'];
const TREE_COLORS = ['#9b7bff', '#ff9bd0', '#7be0c0', '#ffb35c', '#b9a4ff', '#ff8fb8'];
const LAMP_COLORS = ['#ffbf70', '#ffd9a0', '#ff9bd0', '#ffc27a'];

export const PATH_START = 22;
export const PATH_END = -52;

const farFromGates = (x: number, z: number, d: number) => Array.from({ length: GATE_COUNT }, (_, i) => gatePose(i)).every((g) => Math.hypot(g.x - x, g.z - z) > d);

export function villageLayout(density: number) {
  const r = seeded(1692);

  const cottages: CottageSpec[] = [];
  const nC = Math.max(8, Math.round(18 * density));
  for (let tries = 0; cottages.length < nC && tries < nC * 40; tries++) {
    const z = 20 - r() * 68;
    const side = r() < 0.5 ? -1 : 1;
    const x = pathX(z) + side * (9.5 + r() * 14);
    if (!farFromGates(x, z, 7)) continue;
    if (cottages.some((c) => Math.hypot(c.x - x, c.z - z) < 6)) continue;
    cottages.push({ x, z, yaw: Math.atan2(-side * 0.8, 0.6) + (r() - 0.5) * 0.5, scale: 1.5 + r() * 0.7, wall: WALLS[cottages.length % WALLS.length], roof: ROOFS[(cottages.length * 5 + 1) % ROOFS.length] });
  }

  const trees: TreeSpec[] = [];
  const nT = Math.round(64 * density);
  for (let tries = 0; trees.length < nT && tries < nT * 14; tries++) {
    const z = 26 - r() * 84;
    const side = r() < 0.5 ? -1 : 1;
    const x = pathX(z) + side * (7 + r() * 22);
    if (!farFromGates(x, z, 4.5)) continue;
    if (cottages.some((c) => Math.hypot(c.x - x, c.z - z) < 4.5)) continue;
    trees.push({ x, z, s: 1.1 + r() * 1.3, color: TREE_COLORS[trees.length % TREE_COLORS.length], phase: r() * 6.3 });
  }

  const pumpkins: PumpkinSpec[] = [];
  const nP = Math.round(34 * density);
  for (let tries = 0; pumpkins.length < nP && tries < nP * 10; tries++) {
    const z = 22 - r() * 72;
    const side = r() < 0.5 ? -1 : 1;
    const x = pathX(z) + side * (2.8 + r() * (r() < 0.7 ? 5 : 12));
    if (!farFromGates(x, z, 2.6)) continue;
    pumpkins.push({ x, z, s: 0.4 + r() * 0.55, color: PUMPKIN_COLORS[pumpkins.length % PUMPKIN_COLORS.length], yaw: (r() - 0.5) * 1.4, phase: r() * 6.3 });
  }
  // a few at the foot of every gate
  for (let i = 0; i < GATE_COUNT; i++) {
    const g = gatePose(i);
    for (let k = 0; k < 2; k++) pumpkins.push({ x: g.x - g.side * (2.4 + k * 0.7), z: g.z + 1.4 + k * 0.9, s: 0.55 + k * 0.22, color: PUMPKIN_COLORS[(i + k) % PUMPKIN_COLORS.length], yaw: r() * 6, phase: r() * 6.3 });
  }

  const lamps: LampSpec[] = [];
  const step = density >= 0.9 ? 4 : 6;
  for (let z = 16, i = 0; z > PATH_END + 4; z -= step, i++)
    for (const side of [-1, 1]) lamps.push({ x: pathX(z) + side * 1.95, z: z - (side > 0 ? 1.2 : 0), color: LAMP_COLORS[(i + (side > 0 ? 1 : 0)) % LAMP_COLORS.length], phase: i * 1.3 + (side > 0 ? 0.7 : 0) });

  return { cottages, trees, pumpkins, lamps };
}

/** Camera stops: an overview, then one stop per gate, standing on the path and looking sideways at the gate. */
export function villageRailKeys(ats: number[]): RailKey[] {
  const keys: RailKey[] = [];
  const az = PATH_START + 4;
  keys.push({ at: ats[0], pos: [pathX(az) + 1.5, terrainHeight(pathX(az), az) + 6.4, az], look: [pathX(-2), 2.4, -2], fov: 52 });
  for (let i = 0; i < GATE_COUNT; i++) {
    const g = gatePose(i);
    const cz = g.z + 7.4;
    const cx = pathX(cz) - g.side * 0.8;
    keys.push({ at: ats[i + 1], pos: [cx, terrainHeight(cx, cz) + 2.9, cz], look: [g.x - g.side * 0.5, g.y + 2.1, g.z], fov: 50 });
  }
  return keys;
}
