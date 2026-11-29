import { pathX } from '@/lib/terrain';
import { seeded } from '@/lib/id';
import type { RailKey } from '@/three/world/rail';

/**
 * Pure, deterministic placement of the WonderWorld village. No three.js and no React here, so it is unit tested.
 * The village is a long road. The camera walks it from the arrival square (positive z) towards the far hills (negative z),
 * and seven landmarks stand beside it, alternating left and right.
 */

export const GATE_COUNT = 7;
export const PATH_START = 26;
export const PATH_END = -52;
const GATE_Z0 = 4;
const GATE_STEP = 7.5;
const GATE_OFFSET = 6.4;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Ground height. A calm, walkable valley along the road, rolling hills beside it, and taller hills at the sides and far end
 * so the village sits in a bowl. (The landing page's `terrainHeight` has a mound under its portal, so it is not reused.)
 */
export function villageGround(x: number, z: number): number {
  const d = Math.abs(x - pathX(z));
  const away = smooth(2.4, 10, d);
  let h = (Math.sin(x * 0.13 + 1.3) * 1.1 + Math.sin(z * 0.11) * 0.9 + Math.sin((x + z) * 0.07) * 1.5) * (0.12 + 0.88 * away);
  h += smooth(12, 34, d) * (2.4 + 1.4 * Math.sin(z * 0.08 + 0.6)); // the bowl: hills rise away from the road
  h += smooth(-46, -90, z) * (4.2 + 1.6 * Math.sin(x * 0.09)); // far hills closing the road
  h += smooth(34, 60, z) * 3; // low hills behind the arrival square
  return h - 0.6;
}

export interface GatePose {
  x: number;
  y: number;
  z: number;
  /** Rotation about Y so the landmark's front (+z in its own space) faces the road. */
  yaw: number;
  /** -1 left of the road, 1 right. */
  side: -1 | 1;
}

/** Seven landmarks alternate left and right of the road, 7.5 units apart, each turned to face it. */
export function gatePose(i: number): GatePose {
  const z = GATE_Z0 - i * GATE_STEP;
  const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
  const x = pathX(z) + side * GATE_OFFSET;
  return { x, y: villageGround(x, z), z, yaw: Math.atan2(-side, 0.55), side };
}

/** Where the camera ends its fly-through, in landmark space: how far in front of the landmark's centre it stops. */
export const ENTER_Z = [3.1, 3.9, 2.5, 4.0, 3.2, 1.0, 3.6];

/** The pose the camera flies to when entering landmark `i`: standing in its doorway, looking in. */
export function enterPose(i: number): { pos: [number, number, number]; look: [number, number, number]; fov: number } {
  const g = gatePose(i);
  const c = Math.cos(g.yaw);
  const s = Math.sin(g.yaw);
  const at = (x: number, z: number): [number, number] => [g.x + x * c + z * s, g.z - x * s + z * c];
  const [px, pz] = at(0, ENTER_Z[i]);
  const [lx, lz] = at(0, -3);
  return { pos: [px, g.y + 1.9, pz], look: [lx, g.y + 1.9, lz], fov: 68 };
}

/** How high the camera looks at each landmark (taller landmarks are framed higher). */
export const LOOK_Y = [3.6, 3.2, 5.2, 3.6, 3.6, 3.6, 4.4];

/** The arrival square, where the user's friends stroll and the signpost stands. */
export const SQUARE = { x: pathX(15) - 0.4, z: 15, r: 4.6 };
/** The "WonderWorld" signpost, beside the square and turned to face the arrival camera. */
export const SIGNPOST = { x: pathX(9) + 3.8, z: 9, yaw: Math.atan2(pathX(26) + 1.2 - (pathX(9) + 3.8), 26 - 9) };

export interface PropSpec {
  x: number;
  z: number;
  s: number;
  color: string;
  yaw: number;
}

export interface LampSpec {
  x: number;
  z: number;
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
const TREE_COLORS = ['#ffb43a', '#ff8a1f', '#f08ac0', '#6fdcb0', '#8a6be0', '#3fc0a0', '#9b7bff'];
const FLOWER_COLORS = ['#ffb3d1', '#ffd24a', '#b9a4ff', '#ffffff', '#ff8a8a'];

const gates = () => Array.from({ length: GATE_COUNT }, (_, i) => gatePose(i));
const farFromGates = (x: number, z: number, d: number) => gates().every((g) => Math.hypot(g.x - x, g.z - z) > d);
/** Distance from the road's centre line at depth z. */
export const roadDistance = (x: number, z: number) => Math.abs(x - pathX(z));

/** Where a prop may stand: off the road, clear of the landmarks and the square. */
function clear(x: number, z: number, gateGap: number, roadGap: number) {
  if (roadDistance(x, z) < roadGap) return false;
  if (!farFromGates(x, z, gateGap)) return false;
  if (Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r + 1) return false;
  return true;
}

export interface VillageLayout {
  cottages: CottageSpec[];
  trees: PropSpec[];
  pumpkins: PropSpec[];
  flowers: PropSpec[];
  lamps: LampSpec[];
}

/** `density` is 1 on high, about 0.7 on medium and 0.45 on low. Same seed, same village, every time. */
export function villageLayout(density: number): VillageLayout {
  const r = seeded(1692);

  const cottages: CottageSpec[] = [];
  const nC = Math.max(6, Math.round(14 * density));
  for (let tries = 0; cottages.length < nC && tries < nC * 60; tries++) {
    const z = 18 - r() * 62;
    const side = r() < 0.5 ? -1 : 1;
    const x = pathX(z) + side * (11 + r() * 14);
    if (!clear(x, z, 8, 9)) continue;
    if (cottages.some((c) => Math.hypot(c.x - x, c.z - z) < 7)) continue;
    cottages.push({ x, z, yaw: Math.atan2(-side * 0.8, 0.6) + (r() - 0.5) * 0.5, scale: 1.3 + r() * 0.6, wall: WALLS[cottages.length % WALLS.length], roof: ROOFS[(cottages.length * 5 + 1) % ROOFS.length] });
  }

  const trees: PropSpec[] = [];
  const nT = Math.round(58 * density);
  for (let tries = 0; trees.length < nT && tries < nT * 20; tries++) {
    const z = 30 - r() * 90;
    const side = r() < 0.5 ? -1 : 1;
    const x = pathX(z) + side * (8 + r() * 26);
    if (!clear(x, z, 5.5, 6.5)) continue;
    if (cottages.some((c) => Math.hypot(c.x - x, c.z - z) < 5)) continue;
    trees.push({ x, z, s: 0.9 + r() * 1.1, color: TREE_COLORS[trees.length % TREE_COLORS.length], yaw: r() * 6 });
  }

  const pumpkins: PropSpec[] = [];
  const nP = Math.round(24 * density);
  for (let tries = 0; pumpkins.length < nP && tries < nP * 14; tries++) {
    const z = 24 - r() * 70;
    const side = r() < 0.5 ? -1 : 1;
    const x = pathX(z) + side * (3.4 + r() * 6);
    if (!clear(x, z, 3.4, 2.8)) continue;
    pumpkins.push({ x, z, s: 0.4 + r() * 0.5, color: PUMPKIN_COLORS[pumpkins.length % PUMPKIN_COLORS.length], yaw: r() * 6 });
  }

  const flowers: PropSpec[] = [];
  const nF = Math.round(150 * density);
  for (let tries = 0; flowers.length < nF && tries < nF * 8; tries++) {
    const z = 26 - r() * 76;
    const side = r() < 0.5 ? -1 : 1;
    const x = pathX(z) + side * (2.3 + r() * 11);
    if (!clear(x, z, 2.2, 2.0)) continue;
    flowers.push({ x, z, s: 1, color: FLOWER_COLORS[flowers.length % FLOWER_COLORS.length], yaw: 0 });
  }

  const lamps: LampSpec[] = [];
  const step = density >= 0.9 ? 6 : 8;
  for (let z = 22, i = 0; z > PATH_END + 6; z -= step, i++) {
    for (const side of [-1, 1] as const) lamps.push({ x: pathX(z) + side * 2.1, z: z - (side > 0 ? step / 2 : 0) });
  }
  return { cottages, trees, pumpkins, flowers, lamps };
}

/**
 * Camera stops: an overview of the village from above the arrival square, then one stop per landmark, standing on the road
 * and looking sideways at it. `ats` are the eight chapter positions (0..1).
 */
export function villageRailKeys(ats: readonly number[], back = 1, lookDrop = 0): RailKey[] {
  const keys: RailKey[] = [];
  const az = PATH_START;
  keys.push({ at: ats[0], pos: [pathX(az) + 1.2, villageGround(pathX(az), az) + 6.8, az], look: [pathX(-6), 2.6, -6], fov: 54 });
  for (let i = 0; i < GATE_COUNT; i++) {
    const g = gatePose(i);
    const cz = g.z + 8.4;
    const cx = pathX(cz) - g.side * 0.8;
    keys.push({ at: ats[i + 1], pos: [cx, villageGround(cx, cz) + 2.9, cz], look: [g.x - g.side * 0.6, g.y + LOOK_Y[i], g.z], fov: 52 });
  }
  if (back === 1 && lookDrop === 0) return keys;
  // standing further back (for tall, narrow screens) along the line of sight keeps each landmark in frame
  return keys.map((k) => ({
    ...k,
    pos: [k.look[0] + (k.pos[0] - k.look[0]) * back, k.look[1] + (k.pos[1] - k.look[1]) * back, k.look[2] + (k.pos[2] - k.look[2]) * back] as [number, number, number],
    look: [k.look[0], k.look[1] - lookDrop, k.look[2]] as [number, number, number],
  }));
}
