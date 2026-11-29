/**
 * Frame-rate independent damping: moves `cur` towards `target`, covering the same fraction of the distance
 * per second whatever the frame rate. Two steps of dt/2 equal one step of dt. Pure.
 */
export function damp(cur: number, target: number, lambda: number, dt: number): number {
  if (lambda <= 0 || dt <= 0) return cur;
  return target + (cur - target) * Math.exp(-lambda * dt);
}

/** Wraps an angle in radians into -PI..PI. */
export function wrapAngle(a: number): number {
  const t = (a + Math.PI) % (2 * Math.PI);
  return (t < 0 ? t + 2 * Math.PI : t) - Math.PI;
}

/** Like {@link damp} for angles: turns the short way round. Pure. */
export function dampAngle(cur: number, target: number, lambda: number, dt: number): number {
  if (lambda <= 0 || dt <= 0) return cur;
  return cur + wrapAngle(target - cur) * (1 - Math.exp(-lambda * dt));
}

/** A frame time that is safe to use in animation maths: never negative, never more than 50 ms (tab switches, breakpoints). */
export const clampDt = (dt: number): number => (dt < 0 ? 0 : dt > 0.05 ? 0.05 : dt);
