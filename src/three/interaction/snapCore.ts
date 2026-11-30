/** A damped spring on one number: moves to the target with a small, friendly overshoot, and cannot blow up on a slow frame. */
export interface Spring {
  x: number;
  v: number;
}

export const STIFFNESS = 140;
export const DAMPING = 16;

export function springStep(s: Spring, target: number, dt: number, stiffness = STIFFNESS, damping = DAMPING): Spring {
  if (!Number.isFinite(target)) return s;
  const d = Math.min(Math.max(0, Number.isFinite(dt) ? dt : 0), 1 / 30);
  const a = (target - s.x) * stiffness - s.v * damping;
  const v = s.v + a * d;
  return { x: s.x + v * d, v };
}

export const settled = (s: Spring, target: number, eps = 0.002): boolean => Math.abs(s.x - target) < eps && Math.abs(s.v) < eps * 5;
