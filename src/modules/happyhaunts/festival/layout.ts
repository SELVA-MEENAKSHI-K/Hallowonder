/**
 * Pure area layout for the HappyHaunts Music Festival: each area's position and facing around the
 * central plaza. No React, no three.js — ported from `happyhaunts-source/src/world/layout.js`.
 * Every area faces the central plaza: local +z points toward (0, 0, 0).
 */

export type AreaId = 'festival' | 'dance' | 'singing' | 'garden' | 'finale';

export const AREA_ORDER: readonly AreaId[] = ['festival', 'dance', 'singing', 'garden', 'finale'];

export interface AreaLayout {
  pos: [number, number, number];
  rot: number;
  r: number;
  /** Module-identity-adjacent accent used by the HUD/nav chrome for this area (not the 3D stage lighting). */
  color: string;
}

/** `finale` has no fixed plaza slot: its choreography gathers every area's cast at the centre. */
export const LAYOUT: Record<Exclude<AreaId, 'finale'>, AreaLayout> = {
  festival: { pos: [0, 0, -30], rot: 0, r: 15, color: '#ff8a2a' },
  dance: { pos: [-36, 0, -2], rot: Math.PI / 2, r: 13, color: '#ff4fa8' },
  singing: { pos: [36, 0, -2], rot: -Math.PI / 2, r: 13, color: '#58d6ff' },
  garden: { pos: [0, 0, 34], rot: Math.PI, r: 14, color: '#6dffac' },
};

export const AREA_LABEL: Record<AreaId, string> = {
  festival: 'Festival',
  dance: 'Dance Party',
  singing: 'Singing Show',
  garden: 'Music Garden',
  finale: 'Grand Finale',
};

/** The world-space point and target a non-cinematic glance should use, e.g. for a dev-harness check. */
export function areaCenter(id: AreaId): [number, number, number] {
  if (id === 'finale') return [0, 0, 0];
  return LAYOUT[id].pos;
}
