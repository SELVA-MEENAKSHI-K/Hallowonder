import { dampAngle } from '@/three/world/damp';

type V3 = [number, number, number];

/** A route for a walking character. Pure: no React and no three.js. */
export interface WalkPlan {
  /** Waypoints in order, as [x, y, z]. The walker starts at the first. y is interpolated, so slopes work. */
  points: V3[];
  /** Go back to the first waypoint after the last one, for ever. Without it the walker stops at the last. */
  loop: boolean;
  /** Seconds to stand still at every waypoint (0 for none). */
  pauseSec: number;
  /** The actor waves while it stands still. */
  wave?: boolean;
}

export interface WalkerState {
  x: number;
  y: number;
  z: number;
  /** Rotation about the vertical axis, in radians. Characters face +z, so 0 means facing +z. */
  heading: number;
  phase: 'walk' | 'pause';
  /** Index of the waypoint last reached. */
  at: number;
  /** Index of the waypoint being walked to. */
  target: number;
  pauseLeft: number;
  /** True once a non-looping walker has reached its last waypoint. */
  done: boolean;
  /** Total horizontal distance walked, for tests and diagnostics. */
  walked: number;
}

const TURN_RATE = 10;
const EPS = 1e-6;

/** Where a walker starts: standing on the first waypoint, facing the second. */
export function makeWalker(plan: WalkPlan, offsetSec = 0, speed = 1): WalkerState {
  if (plan.points.length === 0) throw new Error('A walk plan needs at least one waypoint.');
  const p = plan.points[0];
  const n = plan.points.length;
  const next = plan.points[n > 1 ? 1 : 0];
  const s: WalkerState = {
    x: p[0], y: p[1], z: p[2],
    heading: n > 1 ? Math.atan2(next[0] - p[0], next[2] - p[2]) : 0,
    phase: n > 1 ? 'walk' : 'pause',
    at: 0, target: n > 1 ? 1 : 0,
    pauseLeft: n > 1 ? 0 : Infinity,
    done: n < 2,
    walked: 0,
  };
  if (offsetSec > 0) advanceWalker(s, plan, offsetSec, speed);
  return s;
}

/**
 * Moves the walker forward by `dt` seconds at `speed` units per second, changing `s` in place and returning it
 * (no allocation, so it is safe in the render loop). It never overshoots a waypoint, however large `dt` is,
 * and carries leftover time into the pause and the next leg.
 */
export function stepWalker(s: WalkerState, plan: WalkPlan, dt: number, speed: number): WalkerState {
  if (s.done || dt <= 0 || speed <= 0) return s;
  const n = plan.points.length;
  let want = s.heading;
  if (s.phase === 'walk') {
    const t = plan.points[s.target];
    const dx = t[0] - s.x;
    const dz = t[2] - s.z;
    if (Math.abs(dx) + Math.abs(dz) > EPS) want = Math.atan2(dx, dz);
  }
  let rem = dt;
  for (let guard = 0; rem > 1e-9 && !s.done && guard < 8; guard++) {
    if (s.phase === 'pause') {
      if (s.pauseLeft > rem) {
        s.pauseLeft -= rem;
        rem = 0;
        break;
      }
      rem -= s.pauseLeft;
      s.pauseLeft = 0;
      s.target = (s.at + 1) % n;
      s.phase = 'walk';
      continue;
    }
    const t = plan.points[s.target];
    const dx = t[0] - s.x;
    const dz = t[2] - s.z;
    const dist = Math.hypot(dx, dz);
    const step = speed * rem;
    if (dist <= step) {
      s.x = t[0];
      s.y = t[1];
      s.z = t[2];
      s.walked += dist;
      rem -= dist / speed;
      s.at = s.target;
      if (!plan.loop && s.at === n - 1) {
        s.done = true;
        s.phase = 'pause';
        s.pauseLeft = Infinity;
      } else if (plan.pauseSec > 0) {
        s.phase = 'pause';
        s.pauseLeft = plan.pauseSec;
      } else {
        s.target = (s.at + 1) % n;
      }
    } else {
      const f = step / dist;
      s.x += dx * f;
      s.y += (t[1] - s.y) * f;
      s.z += dz * f;
      s.walked += step;
      rem = 0;
    }
  }
  s.heading = dampAngle(s.heading, want, TURN_RATE, dt);
  return s;
}

/** Runs the walker forward by `seconds` in small fixed steps (used to stagger actors that share a route). */
export function advanceWalker(s: WalkerState, plan: WalkPlan, seconds: number, speed: number, step = 1 / 30): WalkerState {
  for (let left = seconds; left > 1e-9; left -= step) stepWalker(s, plan, Math.min(step, left), speed);
  return s;
}
