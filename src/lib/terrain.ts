/**
 * Homepage terrain maths (pure, no three.js). One height function is shared by the ground mesh,
 * the glowing path and every prop, so everything sits on the hills instead of floating.
 */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function smoothstep(a: number, b: number, v: number): number {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** z of the portal at the end of the path (negative z is away from the camera). */
export const PORTAL_Z = -18;

/** Gentle S-curve of the pathway centre line at depth z. */
export function pathX(z: number): number {
  return Math.sin(z * 0.16) * 2.6 + Math.sin(z * 0.05 + 1) * 2.2;
}

function hills(x: number, z: number): number {
  return (
    Math.sin(x * 0.13 + 1.3) * 1.1 +
    Math.sin(z * 0.11) * 0.9 +
    Math.sin((x + z) * 0.07) * 1.6 +
    Math.sin(x * 0.31) * Math.cos(z * 0.27) * 0.35
  );
}

export function terrainHeight(x: number, z: number): number {
  const d = Math.abs(x - pathX(z));
  const away = smoothstep(2.2, 8, d); // 0 on the path, 1 well away from it
  let h = hills(x, z) * (0.2 + 0.8 * away); // the valley along the path stays calm and walkable
  const far = smoothstep(-10, -52, z);
  h += far * (3 + 2.6 * Math.sin(x * 0.08 + 0.7) + 1.4 * Math.sin(x * 0.21 + z * 0.05)) * (0.3 + 0.7 * smoothstep(3, 15, d));
  const px = pathX(PORTAL_Z);
  h += Math.exp(-((x - px) ** 2 + (z - PORTAL_Z - 2) ** 2) / 70) * 2.4; // gentle mound under the portal
  return h - 0.8;
}

const portalGround = terrainHeight(pathX(PORTAL_Z), PORTAL_Z);
/** World position of the portal's centre. */
export const PORTAL = { x: pathX(PORTAL_Z), y: portalGround + 3.3, z: PORTAL_Z } as const;
