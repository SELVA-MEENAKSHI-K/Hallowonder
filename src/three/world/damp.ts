/**
 * Frame-rate independent damping: moves `cur` towards `target`, covering the same fraction of the distance
 * per second whatever the frame rate. Two steps of dt/2 equal one step of dt. Pure.
 */
export function damp(cur: number, target: number, lambda: number, dt: number): number {
  if (lambda <= 0 || dt <= 0) return cur;
  return target + (cur - target) * Math.exp(-lambda * dt);
}

/** A frame time that is safe to use in animation maths: never negative, never more than 50 ms (tab switches, breakpoints). */
export const clampDt = (dt: number): number => (dt < 0 ? 0 : dt > 0.05 ? 0.05 : dt);
