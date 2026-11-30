import type { MoveId, Species } from '@/types';

/**
 * The eight dance moves as pure functions of the beat phase (0 to 1). A pose is a set of small numbers the character rig applies on top
 * of its rest pose, so every move looks right on every species and nothing here knows about three.js.
 * Arms use the rig's convention: positive on the right arm and negative on the left raises them (rest is 0.55 and -0.55).
 */
export interface Pose {
  /** Height above the ground. */
  y: number;
  /** Lean forward (positive) or back. */
  rx: number;
  /** Turn about the vertical axis, added to the friend's facing. */
  ry: number;
  /** Tilt side to side. */
  rz: number;
  sx: number;
  sy: number;
  armL: number;
  armR: number;
}

export const REST_POSE: Readonly<Pose> = { y: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, armL: -0.55, armR: 0.55 };

const TAU = Math.PI * 2;

/** How strongly a species shows a move (a cloud is soft, a ghost has no feet to stamp). */
export const SPECIES_AMPLITUDE: Record<Species, number> = { ghost: 0.95, pumpkin: 1, bat: 1, cat: 1, cloud: 0.85, dragon: 1 };

type Raw = (p: number) => Partial<Pose>;

const MOVE_FNS: Record<MoveId, Raw> = {
  hop: (p) => {
    const s = Math.sin(p * Math.PI);
    return { y: s * 0.4, sy: 1 + 0.08 * Math.cos(p * TAU) * 0.5, armR: 0.55 + s * 0.7, armL: -0.55 - s * 0.7 };
  },
  sway: (p) => {
    const s = Math.sin(p * TAU);
    return { rz: s * 0.18, ry: s * 0.15, y: Math.abs(s) * 0.05, armR: 0.55 + s * 0.5, armL: -0.55 + s * 0.5 };
  },
  spin: (p) => ({ ry: p * TAU, y: Math.sin(p * Math.PI) * 0.12, armR: 1.4, armL: -1.4 }),
  wave: (p) => ({ y: Math.sin(p * Math.PI) * 0.05, armR: 2.0 + 0.4 * Math.sin(p * TAU * 3), rz: -0.04 }),
  clap: (p) => {
    const c = Math.sin(p * TAU * 4);
    return { y: Math.abs(c) * 0.06, armR: 1.5 + 0.4 * c, armL: -1.5 + 0.4 * c };
  },
  wiggle: (p) => ({ rz: Math.sin(p * TAU * 4) * 0.22, sx: 1 + 0.05 * Math.sin(p * TAU * 4), armR: 0.55 + 0.4 * Math.sin(p * TAU * 4), armL: -0.55 + 0.4 * Math.sin(p * TAU * 4 + 1) }),
  bow: (p) => {
    const s = Math.sin(p * Math.PI);
    return { rx: 0.55 * s, y: -0.02 * s, armR: 0.55 - 0.3 * s, armL: -0.55 + 0.3 * s };
  },
  jazz: (p) => ({ y: Math.abs(Math.sin(p * TAU * 2)) * 0.1, ry: 0.2 * Math.sin(p * TAU * 2), armR: 2.2 + 0.3 * Math.sin(p * TAU * 5), armL: -(2.2 + 0.3 * Math.sin(p * TAU * 5 + 1)) }),
};

const wrap = (phase: number) => {
  const p = Number.isFinite(phase) ? phase : 0;
  return p - Math.floor(p);
};

/** The pose for `move` at `phase` of one beat. Any phase (even outside 0..1, or not a number) gives a finite pose. */
export function movePose(move: MoveId, phase: number, species: Species = 'ghost'): Pose {
  const fn = MOVE_FNS[move];
  if (!fn) return { ...REST_POSE };
  const raw = fn(wrap(phase));
  const amp = SPECIES_AMPLITUDE[species] ?? 1;
  const out = { ...REST_POSE };
  for (const k of Object.keys(REST_POSE) as (keyof Pose)[]) {
    const v = raw[k];
    // a spin is always one whole turn, so it joins up with the next beat on every species; everything else is softened by species
    const a = move === 'spin' && k === 'ry' ? 1 : amp;
    if (typeof v === 'number') out[k] = REST_POSE[k] + (v - REST_POSE[k]) * a;
  }
  return out;
}
