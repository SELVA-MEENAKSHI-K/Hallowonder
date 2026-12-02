import type { RailKey } from '@/three/world/rail';

/**
 * Pure, deterministic placement of the Hatching Hollow glade. No three.js and no React here, so it is unit tested.
 * Five stations stand in a gentle arc, each about 9 units from the next, so one is in view at a time and the others
 * are comfortably out of frame. The hero friend walks a path that touches every station in order.
 */
export const STATION_IDS = ['nest', 'pond', 'tree', 'floor', 'meadow'] as const;
export type StationId = (typeof STATION_IDS)[number];

export const STATION_LABELS: Record<StationId, string> = {
  nest: 'Egg Nest',
  pond: 'Moonclay Pond',
  tree: 'Costume Tree',
  floor: 'Dance Floor',
  meadow: 'Friendship Meadow',
};

export interface StationPose {
  id: StationId;
  x: number;
  z: number;
  /**
   * Rotation about Y used to lay out each station's own props (the egg ring, ornament ring, pads...): "forward" in a
   * station's local space (+z) points away from the camera, back toward the centre of the glade. Decorations that must
   * face the camera (signs, the hero friend standing posed) use `signYaw` instead.
   */
  yaw: number;
  /** Rotation about Y that makes something facing +z in local space look straight at the camera. `yaw + PI`. */
  signYaw: number;
}

const STEP = 9;
const ARC = 0.52; // radians of arc per step: a gentle curve, not a straight line

/** Station `i`'s position on the arc. Five stations, each `STEP` units from the next along the arc. */
export function stationPose(i: number): StationPose {
  const id = STATION_IDS[Math.max(0, Math.min(STATION_IDS.length - 1, i))];
  const angle = (i - (STATION_IDS.length - 1) / 2) * ARC;
  const r = STEP / ARC;
  const x = Math.sin(angle) * r;
  const z = -r + Math.cos(angle) * r - i * 0.001; // a shallow bowl so later stations feel "further in"
  const yaw = -angle;
  return { id, x, z, yaw, signYaw: yaw + Math.PI };
}

export const STATIONS: StationPose[] = STATION_IDS.map((_, i) => stationPose(i));
export const STATION_BY_ID: Record<StationId, StationPose> = Object.fromEntries(STATIONS.map((s) => [s.id, s])) as Record<StationId, StationPose>;

/** Ground height: a calm bowl around the glade centre, slightly higher at the rim so the horizon reads as hills. */
export function gladeGround(x: number, z: number): number {
  const d = Math.hypot(x - STATIONS[2].x, z - STATIONS[2].z - 6);
  const rim = Math.max(0, d - 14) * 0.22;
  return Math.sin(x * 0.12) * 0.3 + Math.sin(z * 0.1 + 0.4) * 0.3 + rim - 0.4;
}

/** Camera stops: one per station, standing a few units back and slightly above, looking at the station's centre. */
export function gladeRailKeys(ats: readonly number[]): RailKey[] {
  return STATIONS.map((s, i) => {
    const back = 7.4;
    // the camera stands on the side a sign (facing signYaw) would be read from, i.e. displaced along signYaw
    const cx = s.x + Math.sin(s.signYaw) * back;
    const cz = s.z + Math.cos(s.signYaw) * back;
    return { at: ats[i] ?? i / (STATIONS.length - 1), pos: [cx, gladeGround(cx, cz) + 3.6, cz], look: [s.x, gladeGround(s.x, s.z) + 1.8, s.z], fov: 52 };
  });
}

/** How far in front of a station's centre the hero friend stands (and so where every station's own props must be built around). */
export const HERO_STAND_OFFSET = 2.2;

/** Where the hero friend stands at station `i`: in front of its centre, on the camera's side, facing it. Station props
 * (pots, ornaments, drag zones...) are built around this same point, so what the explorer sees lines up with what they touch. */
export function heroStandAt(i: number): { x: number; z: number; y: number } {
  const s = STATIONS[Math.max(0, Math.min(STATIONS.length - 1, i))];
  const x = s.x + Math.sin(s.signYaw) * HERO_STAND_OFFSET;
  const z = s.z + Math.cos(s.signYaw) * HERO_STAND_OFFSET;
  return { x, z, y: gladeGround(x, z) };
}

/** The hero friend's path: standing in front of each station (on the camera's side) in turn, in station order. */
export function heroWaypoints(): [number, number, number][] {
  return STATIONS.map((_, i) => {
    const p = heroStandAt(i);
    return [p.x, p.y, p.z];
  });
}
