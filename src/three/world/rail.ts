import * as THREE from 'three';
import { locateInto, smootherstep, type Segment } from './chapters';

export type V3 = [number, number, number];

export interface RailKey {
  /** Chapter position on the scroll track, 0..1. Keys must be in ascending order. */
  at: number;
  pos: V3;
  look: V3;
  fov?: number;
}

/**
 * A camera path through keyframes. Position and look-at target follow smooth splines that pass exactly through
 * every keyframe, and the camera comes to rest on each one (the segment is eased in and out).
 * `sample` allocates nothing, so it is safe to call every frame.
 */
export class Rail {
  readonly ats: number[];
  private readonly posCurve: THREE.CatmullRomCurve3;
  private readonly lookCurve: THREE.CatmullRomCurve3;
  private readonly fovs: number[];
  private readonly seg: Segment = { i: 0, t: 0 };

  constructor(keys: readonly RailKey[], baseFov = 50) {
    if (keys.length === 0) throw new Error('A Rail needs at least one keyframe.');
    const ks: RailKey[] = keys.length >= 2 ? [...keys] : [keys[0], { ...keys[0], at: 1 }];
    for (let i = 1; i < ks.length; i++) {
      if (!(ks[i].at >= ks[i - 1].at)) throw new Error('Rail keyframes must be in ascending order of "at".');
    }
    this.ats = ks.map((k) => k.at);
    this.fovs = ks.map((k) => k.fov ?? baseFov);
    this.posCurve = new THREE.CatmullRomCurve3(ks.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal');
    this.lookCurve = new THREE.CatmullRomCurve3(ks.map((k) => new THREE.Vector3(...k.look)), false, 'centripetal');
  }

  /** Writes the camera position and look-at target for progress `p` (0..1) and returns the field of view. */
  sample(p: number, outPos: THREE.Vector3, outLook: THREE.Vector3): number {
    const { i, t } = locateInto(p, this.ats, this.seg);
    const s = smootherstep(t);
    const u = (i + s) / (this.ats.length - 1);
    this.posCurve.getPoint(u, outPos);
    this.lookCurve.getPoint(u, outLook);
    return this.fovs[i] + (this.fovs[i + 1] - this.fovs[i]) * s;
  }
}
