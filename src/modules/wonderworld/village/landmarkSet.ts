import * as THREE from 'three';
import { flat, merge, xf } from '@/three/world/geom';
import type { Blob, V3 } from '@/three/kit/builders';
import { gatePose, type GatePose } from './villageLayout';
import { box } from './gateways/trim';
import { GATEWAYS } from './gatewayData';
import type { LParts } from './gateways/trim';
import { buildGhostHouse } from './gateways/ghostHouse';
import { buildPumpkinCottage } from './gateways/pumpkinCottage';
import { buildGlobeTower } from './gateways/globeTower';
import { buildCarnivalTent } from './gateways/carnivalTent';
import { buildArtStudio } from './gateways/artStudio';
import { buildGardenArch } from './gateways/gardenArch';
import { buildFestivalStage } from './gateways/festivalStage';

const BUILDERS: Record<string, () => LParts> = {
  happyhaunts: buildGhostHouse,
  families: buildPumpkinCottage,
  dreamland: buildGlobeTower,
  kindness: buildCarnivalTent,
  studio: buildArtStudio,
  memory: buildGardenArch,
  wonderfest: buildFestivalStage,
};

/** One landmark ready to draw: its pose, its glowing part, its moving part and where things go. */
export interface LandmarkItem {
  id: string;
  index: number;
  pose: GatePose;
  /** Glowing part in landmark space, or null. */
  glow: THREE.BufferGeometry | null;
  /** Moving part, built around `pivot`, or null. */
  anim: THREE.BufferGeometry | null;
  pivot: V3;
  /** In front of the door, in landmark space. */
  door: V3;
  light: THREE.Color;
  /** Where the plaque text sits, in landmark space. */
  plaque: V3;
  /** Radius of the invisible touch target. */
  hit: number;
}

const HIT: Record<string, number> = { happyhaunts: 3.4, families: 3.7, dreamland: 3.1, kindness: 4.1, studio: 4.0, memory: 3.7, wonderfest: 4.6 };

export interface LandmarkSet {
  /** Every landmark's static solid parts, already placed in the world: one draw call. */
  solid: THREE.BufferGeometry;
  items: LandmarkItem[];
  /** Soft shadow discs in world space. */
  blobs: Blob[];
  dispose: () => void;
}

/** Landmark space to world space, for a point on the ground plane. */
export function toWorld(pose: GatePose, x: number, z: number): [number, number] {
  const c = Math.cos(pose.yaw);
  const s = Math.sin(pose.yaw);
  return [pose.x + x * c + z * s, pose.z - x * s + z * c];
}

export function buildLandmarks(): LandmarkSet {
  const solids: THREE.BufferGeometry[] = [];
  const items: LandmarkItem[] = [];
  const blobs: Blob[] = [];
  for (const g of GATEWAYS) {
    const build = BUILDERS[g.id];
    if (!build) continue;
    const pose = gatePose(g.index);
    const p = build();
    // a small wooden plaque board in the front yard (the text is drawn on it in the scene)
    const plaque: V3 = [2.6, 1.25, p.door[2] - 0.9];
    box(p, [0.12, 1.0, 0.12], [plaque[0], 0.5, plaque[2] - 0.05], '#7a4b2a');
    box(p, [1.8, 0.85, 0.1], [plaque[0], plaque[1], plaque[2] - 0.06], '#a8693f');
    box(p, [1.64, 0.7, 0.12], [plaque[0], plaque[1], plaque[2] - 0.05], '#c98a52');
    // a grassy mound under the building, so it never floats on a slope
    p.solid.push(xf(flat(new THREE.CylinderGeometry(3.6, 4.6, 1.8, 24), '#7fdca0'), [0, -0.75, 0]));
    const solid = merge(p.solid);
    xf(solid, [pose.x, pose.y, pose.z], 1, [0, pose.yaw, 0]);
    solids.push(solid);
    p.blobs.forEach((b) => {
      const [wx, wz] = toWorld(pose, b.x, b.z);
      blobs.push({ x: wx, z: wz, r: b.r });
    });
    items.push({
      id: g.id,
      index: g.index,
      pose,
      glow: p.glow.length ? merge(p.glow) : null,
      anim: p.anim.length ? merge(p.anim) : null,
      pivot: p.pivot,
      door: p.door,
      light: new THREE.Color(p.light),
      plaque,
      hit: HIT[g.id] ?? 3.6,
    });
  }
  const solid = merge(solids);
  return {
    solid,
    items,
    blobs,
    dispose: () => {
      solid.dispose();
      items.forEach((i) => {
        i.glow?.dispose();
        i.anim?.dispose();
      });
    },
  };
}
