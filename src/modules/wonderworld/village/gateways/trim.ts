import * as THREE from 'three';
import { bladeGeometry, flat, paint, xf } from '@/three/world/geom';
import { color, glowFlat, smoothstep, type Blob, type V3 } from '@/three/kit/builders';

/**
 * Shared building blocks for the seven landmarks. Every landmark is built in its own space: origin on the ground in the middle,
 * front facing +z. A landmark is three groups of geometry:
 *  - `solid`: static, lit, merged with every other landmark into one draw call
 *  - `glow`: static, bright (bloom picks it up), one draw call per landmark so it can brighten when the landmark wakes
 *  - `anim`: one moving part (weathervane, globe, balloons...), built around the origin, placed at `pivot`
 * The `trim` helpers (window frames, arched doors, bunting, ribbed shapes) give every landmark the same layered finish.
 */
export interface LParts {
  solid: THREE.BufferGeometry[];
  glow: THREE.BufferGeometry[];
  anim: THREE.BufferGeometry[];
  blobs: Blob[];
  /** Where the animated part sits (and turns about), in landmark space. */
  pivot: V3;
  /** Where the camera flies to when entering, and where the resident stands (in front of the door). */
  door: V3;
  /** The warm colour the landmark's own light gives off while awake. */
  light: string;
}

export const newLParts = (pivot: V3, door: V3, light: string): LParts => ({ solid: [], glow: [], anim: [], blobs: [], pivot, door, light });

type Rot = V3;
const ZERO: V3 = [0, 0, 0];

/* ------------------------------------------------------------------ plain shapes */

export const box = (p: LParts, size: V3, pos: V3, hex: string, rot: Rot = ZERO) => void p.solid.push(xf(flat(new THREE.BoxGeometry(...size), hex), pos, 1, rot));
export const cyl = (p: LParts, r: [number, number], h: number, pos: V3, hex: string, seg = 16, rot: Rot = ZERO) => void p.solid.push(xf(flat(new THREE.CylinderGeometry(r[0], r[1], h, seg), hex), pos, 1, rot));
export const cone = (p: LParts, r: number, h: number, pos: V3, hex: string, seg = 16, rot: Rot = ZERO) => void p.solid.push(xf(flat(new THREE.ConeGeometry(r, h, seg), hex), pos, 1, rot));
export const ball = (p: LParts, r: number, pos: V3, hex: string, scale: V3 | number = 1, seg = 12) => void p.solid.push(xf(flat(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4)), hex), pos, scale));
export const torus = (p: LParts, R: number, r: number, pos: V3, hex: string, rot: Rot = ZERO, arc = Math.PI * 2, seg = 24) => void p.solid.push(xf(flat(new THREE.TorusGeometry(R, r, 8, seg, arc), hex), pos, 1, rot));

/** A bright (glowing) shape. `k` is how far above 1 the colour goes, which is what the bloom pass reacts to. */
export const lit = (p: LParts, g: THREE.BufferGeometry, pos: V3, hex: string, k = 1.7, scale: V3 | number = 1, rot: Rot = ZERO) => void p.glow.push(xf(glowFlat(g, hex, k), pos, scale, rot));
export const bulb = (p: LParts, pos: V3, hex: string, r = 0.11, k = 2.2) => lit(p, new THREE.SphereGeometry(r, 7, 5), pos, hex, k);

/** Adds a part to the animated group. `pos` is in landmark space; it is stored relative to the pivot. */
export const moving = (p: LParts, g: THREE.BufferGeometry, pos: V3, scale: V3 | number = 1, rot: Rot = ZERO) => void p.anim.push(xf(g, [pos[0] - p.pivot[0], pos[1] - p.pivot[1], pos[2] - p.pivot[2]], scale, rot));

/* ------------------------------------------------------------------ doors and windows */

/** A door-shaped slab: a rectangle with a round top, base at y = 0, centred on x = 0, extruded along +z. */
export function archSlab(w: number, h: number, depth: number): THREE.BufferGeometry {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 12 });
  g.computeVertexNormals();
  return g;
}

/**
 * An arched doorway: a trim frame and a glowing opening (bright at the foot, deeper towards the top, like light spilling out).
 * `pos` is the foot of the door on the wall surface.
 */
export function archDoor(p: LParts, pos: V3, w: number, h: number, trimHex: string, glowHex: string, k = 1.7, threshold = true) {
  p.solid.push(xf(flat(archSlab(w + 0.4, h + 0.2, 0.16), trimHex), [pos[0], pos[1], pos[2]]));
  const opening = archSlab(w, h, 0.05);
  const base = color(glowHex);
  paint(opening, (_x, y, _z, c) => c.copy(base).multiplyScalar(k * 0.72 * (1.05 - 0.45 * Math.min(1, y / h))));
  p.glow.push(xf(opening, [pos[0], pos[1], pos[2] + 0.14]));
  if (threshold) p.solid.push(xf(flat(new THREE.BoxGeometry(w + 0.9, 0.12, 0.7), '#d9cff0'), [pos[0], pos[1] + 0.06, pos[2] + 0.35]));
}

/** A framed window: a trim frame, a glowing pane and two cross bars. `pos` is the centre on the wall surface. */
export function windowFrame(p: LParts, pos: V3, w: number, h: number, frameHex: string, glowHex: string, k = 1.7) {
  const t = 0.09;
  const [x, y, z] = pos;
  p.solid.push(xf(flat(new THREE.BoxGeometry(w + t * 2, t, 0.14), frameHex), [x, y + h / 2 + t / 2, z]));
  p.solid.push(xf(flat(new THREE.BoxGeometry(w + t * 2, t, 0.14), frameHex), [x, y - h / 2 - t / 2, z]));
  p.solid.push(xf(flat(new THREE.BoxGeometry(t, h, 0.14), frameHex), [x - w / 2 - t / 2, y, z]));
  p.solid.push(xf(flat(new THREE.BoxGeometry(t, h, 0.14), frameHex), [x + w / 2 + t / 2, y, z]));
  p.solid.push(xf(flat(new THREE.BoxGeometry(w, 0.05, 0.15), frameHex), [x, y, z + 0.01]));
  p.solid.push(xf(flat(new THREE.BoxGeometry(0.05, h, 0.15), frameHex), [x, y, z + 0.01]));
  p.glow.push(xf(glowFlat(new THREE.BoxGeometry(w, h, 0.06), glowHex, k), [x, y, z - 0.02]));
}

/** A round porthole with a ring. */
export function roundWindow(p: LParts, pos: V3, r: number, ringHex: string, glowHex: string, k = 1.8) {
  p.solid.push(xf(flat(new THREE.TorusGeometry(r, 0.07, 6, 20), ringHex), pos));
  p.glow.push(xf(glowFlat(new THREE.CircleGeometry(r, 20), glowHex, k), [pos[0], pos[1], pos[2] - 0.02]));
}

/* ------------------------------------------------------------------ decoration */

/** Flags hung along a sagging line. Returns the geometries so the caller can put them in `solid` or `anim`. */
export function buntingFlags(a: V3, b: V3, n: number, sag: number, hexes: string[], size = 0.26): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const g = new THREE.CircleGeometry(size, 3);
    g.rotateZ(-Math.PI / 2);
    flat(g, hexes[k % hexes.length]);
    xf(g, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) - size * 0.5, a[2] + (b[2] - a[2]) * t]);
    out.push(g);
  }
  return out;
}

/** A line of small glowing bulbs along a sagging cord, with the cord itself in `solid`. */
export function stringLights(p: LParts, a: V3, b: V3, n: number, sag: number, hexes: string[], k = 2.2) {
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    bulb(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], hexes[i % hexes.length], 0.09, k);
  }
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2];
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(mid[0], mid[1] - sag, mid[2]), new THREE.Vector3(...b));
  p.solid.push(flat(new THREE.TubeGeometry(curve, 14, 0.018, 4), '#5b3d7a'));
}

/** A rounded, ribbed ball (a pumpkin, a lantern body...). Ridges run top to bottom; `lobes` is how many. */
export function ribbedBall(rx: number, ry: number, rz: number, lobes: number, depth: number, ridgeHex: string, grooveHex: string, seg = 36): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const th = Math.atan2(z, x);
    const w = Math.sqrt(Math.max(0, 1 - y * y));
    let k = 1 + depth * Math.cos(lobes * th) * w;
    k *= 1 - 0.18 * smoothstep(0.82, 1, Math.abs(y));
    pos.setXYZ(i, x * k * rx, y * ry, z * k * rz);
  }
  g.computeVertexNormals();
  const ridge = color(ridgeHex);
  const groove = color(grooveHex);
  paint(g, (x, y, z, c) => {
    const th = Math.atan2(z, x);
    const t = 0.5 + 0.5 * Math.cos(lobes * th);
    c.copy(groove).lerp(ridge, t).multiplyScalar(0.85 + 0.3 * smoothstep(-0.9, 0.7, y / ry));
  });
  return g;
}

/** A curled vine and two leaves, centred on `at`. */
export function vine(p: LParts, at: V3, hexVine = '#58b05a', scale = 1) {
  const pts = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    const a = t * Math.PI * 3.2;
    return new THREE.Vector3(at[0] + Math.cos(a) * 0.3 * scale * (1 - t * 0.5), at[1] + (t * 0.35 - 0.04 * i) * scale, at[2] + Math.sin(a) * 0.3 * scale * (1 - t * 0.5));
  });
  p.solid.push(flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.04 * scale, 5), hexVine));
  p.solid.push(xf(bladeGeometry(0.9 * scale, 0.5 * scale, 0.4, '#3f9a4a', '#8fd25a'), [at[0] + 0.15, at[1] - 0.1, at[2] + 0.1], 1, [-0.9, 0.6, 0.5]));
  p.solid.push(xf(bladeGeometry(0.75 * scale, 0.42 * scale, 0.35, '#3f9a4a', '#8fd25a'), [at[0] - 0.15, at[1] - 0.12, at[2] - 0.05], 1, [-0.8, 3.4, -0.4]));
}

/** A row of pickets in an arc in front of a building. */
export function picketFence(p: LParts, centre: V3, radius: number, from: number, to: number, n: number, hex: string, h = 0.7) {
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / (n - 1);
    const x = centre[0] + Math.sin(a) * radius;
    const z = centre[2] + Math.cos(a) * radius;
    p.solid.push(xf(flat(new THREE.BoxGeometry(0.16, h, 0.06), hex), [x, centre[1] + h / 2, z], 1, [0, a, 0]));
    p.solid.push(xf(flat(new THREE.ConeGeometry(0.1, 0.16, 4), hex), [x, centre[1] + h + 0.08, z], 1, [0, a + Math.PI / 4, 0]));
  }
  // the rail is short boxes between pickets, which lines up exactly with them
  for (let i = 0; i < n - 1; i++) {
    const a0 = from + ((to - from) * i) / (n - 1);
    const a1 = from + ((to - from) * (i + 1)) / (n - 1);
    const x0 = centre[0] + Math.sin(a0) * radius;
    const z0 = centre[2] + Math.cos(a0) * radius;
    const x1 = centre[0] + Math.sin(a1) * radius;
    const z1 = centre[2] + Math.cos(a1) * radius;
    const len = Math.hypot(x1 - x0, z1 - z0);
    p.solid.push(xf(flat(new THREE.BoxGeometry(len, 0.05, 0.05), hex), [(x0 + x1) / 2, centre[1] + h * 0.6, (z0 + z1) / 2], 1, [0, Math.atan2(-(z1 - z0), x1 - x0), 0]));
  }
}

/**
 * Hard-edged vertical stripes on a cylinder or cone (a circus tent, a pole). Each triangle gets one colour from the angle of its middle,
 * so the stripes do not blur. `count` is the number of stripes of each colour pair around the shape.
 */
export function stripedRound(g: THREE.BufferGeometry, count: number, hexA: string, hexB: string): THREE.BufferGeometry {
  const ng = g.toNonIndexed();
  g.dispose();
  const pos = ng.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const a = color(hexA);
  const b = color(hexB);
  for (let t = 0; t < pos.count; t += 3) {
    let cx = 0;
    let cz = 0;
    for (let k = 0; k < 3; k++) {
      cx += pos.getX(t + k);
      cz += pos.getZ(t + k);
    }
    const ang = Math.atan2(cz, cx) + Math.PI;
    const c = Math.floor((ang / (Math.PI * 2)) * count * 2 + 1e-6) % 2 === 0 ? a : b;
    for (let k = 0; k < 3; k++) {
      col[(t + k) * 3] = c.r;
      col[(t + k) * 3 + 1] = c.g;
      col[(t + k) * 3 + 2] = c.b;
    }
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return ng;
}

/** A triangular gable end (the end wall of a pitched roof), base at y = 0, extruded along +z. */
export function gableSlab(w: number, h: number, depth: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.computeVertexNormals();
  return g;
}
