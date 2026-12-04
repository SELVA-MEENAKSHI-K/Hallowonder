import { forwardRef, useEffect, useMemo, useRef, type ForwardedRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { motionScale } from './common';
import { festivalAudio } from '@/services/audio/festivalEngine';

/**
 * The festival's creature rig (HappyHaunts Music Festival). Deliberately separate from `CharacterModel.tsx`:
 * different species set, a beat-driven pose system instead of sculpting, and singer/drummer/player performance
 * roles. Nothing here is imported by, or imports, `CharacterModel.tsx` — see the HappyHaunts design doc, section 4.
 */

export type FestivalSpecies = 'pumpkin' | 'ghost' | 'cat' | 'bat' | 'sprout' | 'mummy' | 'puff';
export type FestivalMove = 'bounce' | 'wave' | 'spin' | 'clap' | 'jump' | 'sway' | 'point' | 'shimmy' | 'cheer';
export type FestivalRole = 'dancer' | 'singer' | 'drummer' | 'player' | 'choir';

export const FESTIVAL_MOVES: readonly FestivalMove[] = ['bounce', 'wave', 'spin', 'clap', 'jump', 'sway', 'point', 'shimmy', 'cheer'];

interface SpeciesDef {
  body: string;
  limb: string;
  face: [number, number];
  eye: number;
  float?: number;
}

export const FESTIVAL_SPECIES: Record<FestivalSpecies, SpeciesDef> = {
  pumpkin: { body: '#ff8a24', limb: '#ffa23c', face: [0.02, 0.8], eye: 0.17 },
  ghost: { body: '#e9f2ff', limb: '#e9f2ff', face: [0.3, 0.625], eye: 0.15, float: 0.35 },
  cat: { body: '#4a357a', limb: '#5a438f', face: [0.2, 0.7], eye: 0.2 },
  bat: { body: '#9a5cff', limb: '#9a5cff', face: [0.08, 0.7], eye: 0.19, float: 0.7 },
  sprout: { body: '#63e07b', limb: '#4fcd69', face: [0.14, 0.7], eye: 0.18 },
  mummy: { body: '#efe3c4', limb: '#e6d6b0', face: [0.18, 0.7], eye: 0.17 },
  puff: { body: '#ff6fb5', limb: '#ff8cc6', face: [0.08, 0.75], eye: 0.2 },
};

/* ---------- shared geometry and material caches (local to this rig; never shared with CharacterModel) ---------- */

const sphere = new THREE.SphereGeometry(1, 28, 20);
const lowSphere = new THREE.SphereGeometry(1, 14, 10);
const capsule = new THREE.CapsuleGeometry(1, 2.4, 4, 10);
const cone = new THREE.ConeGeometry(1, 1, 18);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 18);
const torus = new THREE.TorusGeometry(1, 0.12, 8, 32);
const smile = new THREE.TorusGeometry(1, 0.2, 8, 18, Math.PI);

function ribbed(ribs = 10, depth = 0.09): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 80, 40);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.x, v.z);
    const r = 1 - depth + depth * Math.pow(Math.abs(Math.sin((a * ribs) / 2 + Math.PI / 2)), 0.4);
    p.setXYZ(i, v.x * r, v.y * (0.94 + 0.06 * r), v.z * r);
  }
  g.computeVertexNormals();
  return g;
}
const pumpkinGeo = ribbed();

const ghostGeo = (() => {
  const pts = [[0.001, 1.0], [0.3, 0.96], [0.55, 0.78], [0.68, 0.48], [0.7, 0.1], [0.72, -0.3], [0.82, -0.65], [0.9, -0.86]]
    .map((a) => new THREE.Vector2(a[0], a[1]))
    .reverse();
  const g = new THREE.LatheGeometry(pts, 48);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < -0.4) {
      const a = Math.atan2(p.getX(i), p.getZ(i));
      p.setY(i, y + Math.sin(a * 8) * 0.13 * Math.min(1, (-0.4 - y) * 3));
    }
  }
  g.computeVertexNormals();
  return g;
})();

const matCache = new Map<string, THREE.MeshStandardMaterial>();
/** A cached standard material, local to this rig's own cache (never `CharacterModel`'s). */
export function festivalMat(color: string, glow = 0.16, rough = 0.55): THREE.MeshStandardMaterial {
  const k = color + glow + rough;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: rough });
    matCache.set(k, m);
  }
  return m;
}
const basicCache = new Map<string, THREE.MeshBasicMaterial>();
function basic(color: string): THREE.MeshBasicMaterial {
  const k = 'b' + color;
  let m = basicCache.get(k);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color });
    basicCache.set(k, m);
  }
  return m;
}

type V3 = [number, number, number];
function M({ g = sphere, m, p, s, r, ...rest }: { g?: THREE.BufferGeometry; m: THREE.Material; p?: V3; s?: number | V3; r?: V3 } & Record<string, unknown>) {
  return <mesh geometry={g} material={m} position={p} scale={s} rotation={r as V3 | undefined} {...rest} />;
}

interface WingRefs {
  wings: (THREE.Group | null)[];
}

/**
 * Performance note (HappyHaunts Music Festival, T10 optimization pass): the body of every species is a
 * handful of small static sub-meshes (ears, stems, horns, fangs, the puff's 20-odd leg-sphere instances)
 * that never move relative to each other or their parent `head` group. Per the approved festival-specific
 * optimization plan (Option C): bake each sub-mesh's colour into vertex colours and merge them into ONE
 * static geometry per species, drawn with ONE material (`vertexColors`). This cuts the puff species from
 * ~28 draw calls down to 1, with zero change to animation, since the merge only ever combines meshes that
 * already shared one rigid parent transform. Eyes, mouth, arms, feet and wings are never touched here —
 * they stay individually animated exactly as before.
 */
interface BodyPart { geo: THREE.BufferGeometry; color: THREE.Color; p?: V3; s?: V3; r?: V3 }

function partGeo(part: BodyPart): THREE.BufferGeometry {
  const g = part.geo.clone();
  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3(...(part.p ?? [0, 0, 0]));
  const scl = new THREE.Vector3(...(part.s ?? [1, 1, 1]));
  const rot = new THREE.Euler(...(part.r ?? [0, 0, 0]));
  m4.compose(pos, new THREE.Quaternion().setFromEuler(rot), scl);
  g.applyMatrix4(m4);
  const count = g.attributes.position.count;
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) col.set([part.color.r, part.color.g, part.color.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Merges same-topology-free parts (mixed geometry types are fine) into one vertex-coloured geometry. */
function mergeBody(parts: BodyPart[]): THREE.BufferGeometry {
  const flat = parts.map((part) => {
    const g = partGeo(part);
    const indexed = g.index ? g.toNonIndexed() : g;
    if (indexed !== g) g.dispose();
    return indexed;
  });
  const merged = mergeGeometries(flat, false);
  flat.forEach((g) => g.dispose());
  if (!merged) throw new Error('FestivalCreature: body merge failed');
  return merged;
}

const colorCache = new Map<string, THREE.Color>();
const col = (hex: string): THREE.Color => {
  let c = colorCache.get(hex);
  if (!c) { c = new THREE.Color(hex); colorCache.set(hex, c); }
  return c;
};

const vertexBodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
const vertexGhostMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissiveIntensity: 0.32 });
const vertexBasicMat = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Both eyes (4 parts each) baked into one static geometry, scaled as a unit by the blink animation. */
function buildEyePairGeometry(eyeSize: number): THREE.BufferGeometry {
  const e = eyeSize;
  const parts: BodyPart[] = [];
  for (const i of [-1, 1]) {
    parts.push({ geo: sphere, color: col('#ffffff'), p: [i * 0.25, 0.08, -0.04], s: [e, e * 1.12, e * 0.55] });
    parts.push({ geo: sphere, color: col('#1b0a33'), p: [i * 0.25 - i * 0.015, 0.07, -0.04 + e * 0.4], s: [e * 0.66, e * 0.76, e * 0.3] });
    parts.push({ geo: lowSphere, color: col('#ffffff'), p: [i * 0.25 + 0.04, 0.08 + 0.06, -0.04 + e * 0.7], s: [e * 0.24, e * 0.24, e * 0.24] });
    parts.push({ geo: lowSphere, color: col('#ffffff'), p: [i * 0.25 - 0.045, 0.08 - 0.05, -0.04 + e * 0.7], s: [e * 0.11, e * 0.11, e * 0.11] });
  }
  return mergeBody(parts);
}

/** Both cheek blushes baked into one static geometry. */
function buildCheeksGeometry(): THREE.BufferGeometry {
  const parts: BodyPart[] = [];
  for (const i of [-1, 1]) parts.push({ geo: lowSphere, color: col('#ff5f8f'), p: [i * 0.43, -0.12, -0.09], s: [0.1, 0.065, 0.03], r: [0, i * 0.55, 0] });
  return mergeBody(parts);
}

/** The open-mouth's 2 parts baked into one static geometry (toggled as a unit, so merging loses nothing). */
function buildMouthOpenGeometry(): THREE.BufferGeometry {
  return mergeBody([
    { geo: sphere, color: col('#2c0a35'), s: [0.11, 0.13, 0.05] },
    { geo: lowSphere, color: col('#ff6d8b'), p: [0, -0.055, 0.032], s: [0.07, 0.045, 0.025] },
  ]);
}

/** One arm's capsule + hand (same limb colour, same rigid parent — the arm's own rotating group) merged. */
function buildArmGeometry(side: 1 | -1, limbColor: string): THREE.BufferGeometry {
  return mergeBody([
    { geo: capsule, color: col(limbColor), p: [side * 0.07, -0.24, 0], s: [0.11, 0.11, 0.11], r: [0, 0, side * 0.28] },
    { geo: lowSphere, color: col(limbColor), p: [side * 0.15, -0.5, 0], s: [0.15, 0.15, 0.15] },
  ]);
}

/** The singer's handheld microphone (stand + ball head, 2 parts, static relative to the arm). */
function buildMicGeometry(): THREE.BufferGeometry {
  return mergeBody([
    { geo: cyl, color: col('#32264f'), s: [0.045, 0.34, 0.045] },
    { geo: lowSphere, color: col('#ffd76a'), p: [0, 0.22, 0], s: [0.12, 0.12, 0.12] },
  ]);
}

/** Builds the merged static-body geometry for one species + its current body colour. Memoised by caller. */
function buildBodyGeometry(type: FestivalSpecies, body: string): THREE.BufferGeometry {
  const b = col(body);
  if (type === 'pumpkin') {
    return mergeBody([
      { geo: pumpkinGeo, color: b, s: [0.86, 0.74, 0.8] },
      { geo: cyl, color: col('#5b8f3a'), p: [0.03, 0.82, 0], s: [0.08, 0.28, 0.08], r: [0, 0, -0.3] },
      { geo: sphere, color: col('#7ccf55'), p: [0.26, 0.75, 0], s: [0.24, 0.04, 0.13], r: [0, 0, -0.35] },
    ]);
  }
  if (type === 'ghost') return partGeo({ geo: ghostGeo, color: b, s: [0.95, 0.98, 0.9] });
  if (type === 'cat') {
    const parts: BodyPart[] = [{ geo: sphere, color: b, p: [0, 0.05, 0], s: [0.74, 0.72, 0.68] }];
    for (const i of [-1, 1]) {
      // ears sit in a rotated local frame (group rotation.z = -i*0.45): apply that as part of the bake
      const er = new THREE.Euler(0, 0, -i * 0.45);
      const bake = (geo: THREE.BufferGeometry, p: V3, s: V3, color: THREE.Color) => {
        const g = geo.clone();
        const m4 = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(er), new THREE.Vector3(1, 1, 1));
        g.applyMatrix4(m4);
        return { geo: g, color, p: [i * 0.45, 0.65, 0] as V3, s } as BodyPart;
      };
      parts.push(bake(cone, [0, 0, 0], [0.24, 0.45, 0.16], b));
      parts.push(bake(cone, [0, -0.03, 0.08], [0.12, 0.26, 0.08], col('#ff8fc0')));
    }
    parts.push({ geo: cyl, color: col('#251a45'), p: [0.08, 0.76, 0], s: [0.55, 0.05, 0.55], r: [0, 0, -0.2] });
    parts.push({ geo: cone, color: col('#251a45'), p: [0.08, 1.12, 0], s: [0.32, 0.72, 0.32], r: [0, 0, -0.2] });
    parts.push({ geo: torus, color: col('#ffcb3d'), p: [0.08, 0.86, 0], s: [0.28, 0.28, 0.28], r: [Math.PI / 2, 0, -0.2] });
    parts.push({ geo: capsule, color: b, p: [0.55, -0.35, -0.5], s: [0.1, 0.22, 0.1], r: [0.5, 0, -0.9] });
    return mergeBody(parts);
  }
  if (type === 'bat') {
    const parts: BodyPart[] = [{ geo: sphere, color: b, s: [0.68, 0.7, 0.62] }];
    for (const i of [-1, 1]) parts.push({ geo: cone, color: b, p: [i * 0.34, 0.68, 0], s: [0.18, 0.46, 0.12], r: [0, 0, -i * 0.4] });
    for (const i of [-1, 1]) parts.push({ geo: cone, color: col('#ffffff'), p: [i * 0.09, -0.27, 0.6], s: [0.04, 0.1, 0.03], r: [Math.PI, 0, 0] });
    // the bat's wings are independently animated (rotation.y), so they stay as their own group below, not merged here
    return mergeBody(parts);
  }
  if (type === 'sprout') {
    const parts: BodyPart[] = [{ geo: sphere, color: b, s: [0.72, 0.84, 0.66] }];
    for (const i of [-1, 1]) parts.push({ geo: cone, color: col('#ffd35c'), p: [i * 0.4, 0.82, 0], s: [0.13, 0.4, 0.13], r: [0, 0, -i * 0.45] });
    parts.push({ geo: sphere, color: col('#c9ffb0'), p: [0, -0.38, 0.4], s: [0.4, 0.3, 0.3] });
    for (const p of [[-0.45, 0.3, 0.45], [0.5, -0.1, 0.42], [0.38, 0.5, 0.42]] as const) {
      parts.push({ geo: lowSphere, color: col('#38a653'), p: [p[0], p[1], p[2]], s: [0.09, 0.09, 0.09] });
    }
    return mergeBody(parts);
  }
  if (type === 'mummy') {
    const parts: BodyPart[] = [{ geo: sphere, color: b, s: [0.7, 0.8, 0.65] }];
    for (const [y, r, t] of [[0.56, 0.5, 0.18], [-0.02, 0.7, -0.14], [-0.34, 0.65, 0.16], [-0.57, 0.5, -0.1]] as const) {
      parts.push({ geo: torus, color: col('#cbb98e'), p: [0, y, 0], s: [r, r * 0.93, 0.42], r: [Math.PI / 2 + t, t * 0.5, 0] });
    }
    return mergeBody(parts);
  }
  // puff (spider-like): 26 leg-sphere instances + the body sphere + the 2 antenna assemblies' static parts
  const parts: BodyPart[] = [{ geo: sphere, color: b, s: [0.7, 0.7, 0.7] }];
  for (let i = 0; i < 26; i++) {
    const y = 1 - (i / 25) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.4;
    const z = Math.sin(a) * r;
    if (z > 0.4 && y < 0.6) continue;
    parts.push({ geo: lowSphere, color: b, p: [Math.cos(a) * r * 0.62, y * 0.62, z * 0.62], s: [0.22, 0.22, 0.22] });
  }
  for (const i of [-1, 1]) {
    parts.push({ geo: cyl, color: col('#ffd1e8'), p: [i * 0.28, 0.78, 0], s: [0.025, 0.4, 0.025], r: [0, 0, -i * 0.35] });
    // the antenna tip sits at local +0.25 along the rotated stalk; precompute its world-ish offset the same way the group did
    const tipOffset = new THREE.Vector3(0, 0.25, 0).applyEuler(new THREE.Euler(0, 0, -i * 0.35));
    parts.push({ geo: lowSphere, color: col('#fff27a'), p: [i * 0.28 + tipOffset.x, 0.78 + tipOffset.y, tipOffset.z], s: [0.1, 0.1, 0.1] });
  }
  return mergeBody(parts);
}

/** The merged static body mesh for one creature. Bat also renders its independently-animated wings (unmerged). */
function Body({ type, body, refs }: { type: FestivalSpecies; body: string; refs: WingRefs }) {
  const geo = useMemo(() => buildBodyGeometry(type, body), [type, body]);
  useEffect(() => () => geo.dispose(), [geo]);
  const mat = type === 'ghost' ? vertexGhostMat : vertexBodyMat;
  return (
    <>
      <mesh geometry={geo} material={mat} />
      {type === 'bat' &&
        [-1, 1].map((i) => (
          <group key={'w' + i} ref={(el) => { refs.wings[i < 0 ? 0 : 1] = el; }} position={[i * 0.5, 0.1, -0.2]}>
            {([[0.45, 0.14, 0.46, 0.28], [0.9, 0.06, 0.34, 0.22], [1.22, -0.06, 0.24, 0.15]] as const).map(([x, y, w, h], k) => (
              <M key={k} m={festivalMat('#6b37c9', 0.3)} p={[i * x, y, 0]} s={[w, h, 0.04]} r={[0, 0, i * (0.2 - k * 0.25)]} />
            ))}
          </group>
        ))}
    </>
  );
}

const smoothStep = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/** Assigns a value to both a local ref and a forwarded ref (function or object form). */
function setForwardedRef<T>(forwarded: ForwardedRef<T>, local: { current: T | null }, value: T | null): void {
  local.current = value;
  if (typeof forwarded === 'function') forwarded(value);
  else if (forwarded) (forwarded as MutableRefObject<T | null>).current = value;
}

interface Pose {
  x: number; y: number; tz: number; tx: number; ry: number; spin: number; sq: number; al: number; ar: number; fl: number; fr: number; ax: number; hz: number;
}

/** A pose for a given move at musical time `b` (in beats). Pure: finite for every move, every phase, every seed. */
export function festivalPose(move: FestivalMove, b: number, o: number): Pose {
  const f = b % 1;
  const hop = Math.sin(f * Math.PI);
  const s = Math.sin(b * Math.PI);
  const c = Math.cos(b * Math.PI);
  const side = Math.floor(b) % 2 ? 1 : -1;
  const p: Pose = { x: 0, y: hop * 0.16, tz: 0, tx: 0, ry: 0, spin: 0, sq: Math.exp(-f * 8) * 0.11, al: 0.35, ar: 0.35, fl: 0, fr: 0, ax: 0, hz: 0 };
  if (move === 'bounce') { p.y = hop * 0.3; p.al = p.ar = 0.5 + hop * 0.8; p.fl = side > 0 ? hop * 0.2 : 0; p.fr = side < 0 ? hop * 0.2 : 0; p.hz = s * 0.12; }
  if (move === 'wave') { p.al = 2.2 + Math.sin(b * Math.PI + o) * 0.6; p.ar = 2.2 - Math.sin(b * Math.PI + o) * 0.6; p.tz = Math.sin(((b * Math.PI) / 2) * 2 + o) * 0.17; p.x = s * 0.22; }
  if (move === 'spin') { p.spin = smoothStep(((b % 4) - 2) / 2) * Math.PI * 2; p.al = p.ar = 1.5; p.y = b % 4 > 2 ? Math.sin(((b % 4 - 2) / 2) * Math.PI) * 0.65 : hop * 0.14; }
  if (move === 'clap') { const k = Math.exp(-f * 7); p.ax = -1.2; p.al = p.ar = 0.25 - k * 0.65 + (1 - k) * 0.55; p.tx = k * 0.1; p.x = s * 0.18; }
  if (move === 'jump') { const q = (b % 2) / 2; p.y = Math.sin(q * Math.PI) * 1.05; p.al = p.ar = 0.3 + Math.sin(q * Math.PI) * 2.4; p.sq = q < 0.12 ? 0.22 : -Math.sin(q * Math.PI) * 0.07; p.fl = p.fr = Math.sin(q * Math.PI) * 0.18; }
  if (move === 'sway') { p.tz = Math.sin((b * Math.PI) / 2) * 0.22; p.x = Math.sin((b * Math.PI) / 2) * 0.3; p.y = hop * 0.07; p.al = 0.8 + s * 0.35; p.ar = 0.8 - s * 0.35; p.hz = -p.tz * 0.6; }
  if (move === 'point') { p.al = side > 0 ? 2.5 : -0.1; p.ar = side < 0 ? 2.5 : -0.1; p.tz = side * 0.17; p.ry = side * 0.4; p.fr = side > 0 ? 0.25 * hop : 0; p.fl = side < 0 ? 0.25 * hop : 0; }
  if (move === 'shimmy') { p.ry = Math.sin(b * Math.PI * 4) * 0.22; p.x = c * 0.28; p.al = 1.4 + c * 0.3; p.ar = 1.4 - c * 0.3; p.sq = 0.06 + Math.sin(b * Math.PI * 4) * 0.04; }
  if (move === 'cheer') { p.al = p.ar = 2.6 + Math.sin(b * Math.PI * 2) * 0.25; p.y = hop * 0.5; }
  return p;
}

export interface FestivalCreatureProps {
  type?: FestivalSpecies;
  color?: string;
  position?: V3;
  rotation?: number;
  scale?: number;
  seed?: number;
  role?: FestivalRole;
  /** Which choir/band voice this performer sings or plays (0-3). */
  part?: number;
  /** A fixed move, or a function of the current bar returning a move id. Falls back to a beat-cycled default. */
  move?: FestivalMove | ((bar: number) => FestivalMove);
  /** False lets this performer drift out of beat-lockstep with identical others (crowd variety). */
  sync?: boolean;
  shadow?: boolean;
}

/**
 * One festival performer: 7 species, a shared beat-driven pose rig, and tap-to-twirl (the "twirl a creature"
 * interaction preserved from the source). Click and keyboard (via the twin button rendered by the area) both
 * call the same poke response.
 */
export const FestivalCreature = forwardRef<THREE.Group, FestivalCreatureProps>(function FestivalCreature(
  { type = 'pumpkin', color, position = [0, 0, 0], rotation = 0, scale = 1, seed = 0, role = 'dancer', part = 0, move, sync = true, shadow = true },
  ref,
) {
  const sp = FESTIVAL_SPECIES[type];
  const body = color || sp.body;
  const root = useRef<THREE.Group>(null);
  const rig = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const feet = useRef<(THREE.Mesh | null)[]>([]);
  const eyes = useRef<THREE.Group>(null);
  const mouthOpen = useRef<THREE.Group>(null);
  const mouthShut = useRef<THREE.Mesh>(null);
  const refs = useMemo<WingRefs>(() => ({ wings: [] }), []);
  const st = useRef({ p: festivalPose('bounce', 0, 0), poke: -10, blink: 1 + Math.random() * 3, emit: 0 });
  const world = useMemo(() => new THREE.Vector3(), []);
  const [fy, fz] = sp.face;
  const clockRef = useRef(0);

  useFrame(({ clock }, dt) => {
    const o = root.current;
    if (!o) return;
    let v: THREE.Object3D | null = o;
    while (v) { if (!v.visible) return; v = v.parent; }
    const t = clock.elapsedTime;
    clockRef.current = t;
    const s = st.current;
    const b = festivalAudio.beat();
    const bar = Math.floor(b / 4);
    const k = 1 - Math.exp(-14 * Math.min(dt, 0.05) * motionScale());
    const mouth = role === 'singer' || role === 'choir' ? festivalAudio.mouth(part) : null;
    let mv: FestivalMove = typeof move === 'function' ? move(bar) : (move ?? FESTIVAL_MOVES[(Math.floor(b / 8) * 3 + (sync ? 0 : seed * 2)) % 8]);
    if (role === 'singer') mv = 'sway';
    if (role === 'drummer' || role === 'player') mv = 'bounce';
    const tg = festivalPose(mv, b + (sync ? 0 : seed % 2), seed * 0.8);
    if (role === 'singer') {
      const on = !!mouth && mouth.open > 0.05;
      tg.al = on ? 0.9 + Math.sin((b * Math.PI) / 2 + seed) * 0.5 : 0.3;
      tg.ar = -0.35;
      tg.ax = 0;
      tg.tx = on ? -0.1 : 0;
      tg.y = on ? 0.08 : 0;
    }
    if (role === 'drummer') { const e = (b * 2) % 2; tg.ax = -1.1; tg.al = 0.5 + (e < 1 ? Math.sin(e * Math.PI) : 0) * 0.9; tg.ar = 0.5 + (e >= 1 ? Math.sin((e - 1) * Math.PI) : 0) * 0.9; }
    if (role === 'player') { tg.ax = -0.9; tg.al = 0.7; tg.ar = -0.1 + Math.sin(b * Math.PI * 4) * 0.25; tg.tz = Math.sin((b * Math.PI) / 2) * 0.12; }
    const since = t - s.poke;
    const p = s.p;
    (Object.keys(tg) as (keyof Pose)[]).forEach((key) => { if (key !== 'spin') p[key] += (tg[key] - p[key]) * k; });
    const poke = since < 1.1 ? since / 1.1 : null;
    if (rig.current) {
      rig.current.position.set(p.x, p.y + (poke !== null ? Math.sin(poke * Math.PI) * 1.4 : 0) + (sp.float ? sp.float + Math.sin(t * 2 + seed) * 0.12 * motionScale() : 0), 0);
      rig.current.rotation.set(p.tx, p.ry + tg.spin + (poke !== null ? smoothStep(poke) * Math.PI * 4 : 0), p.tz);
    }
    if (torso.current) torso.current.scale.set(1 + p.sq * 0.6, 1 - p.sq, 1 + p.sq * 0.6);
    if (head.current) head.current.rotation.z = p.hz * 0.4;
    const [al, ar] = arms.current;
    if (al) al.rotation.set(p.ax, 0, -p.al);
    if (ar) ar.rotation.set(p.ax, 0, p.ar);
    if (feet.current[0]) feet.current[0]!.position.y = -0.84 + p.fl;
    if (feet.current[1]) feet.current[1]!.position.y = -0.84 + p.fr;
    if (refs.wings[0] && refs.wings[1]) {
      const w = Math.sin(t * 9 + seed) * 0.55 * motionScale();
      refs.wings[0].rotation.y = -w;
      refs.wings[1].rotation.y = w;
    }
    s.blink -= dt;
    if (s.blink < -0.12) s.blink = 2 + Math.random() * 3;
    if (eyes.current) eyes.current.scale.y = s.blink < 0 ? 0.12 : 1;
    const cheering = mv === 'cheer' || mv === 'jump' || poke !== null;
    const open = mouth ? mouth.open : cheering ? 0.7 + Math.sin(t * 8) * 0.15 : 0;
    const wide = mouth ? mouth.wide : 1.1;
    if (mouthOpen.current) mouthOpen.current.visible = open > 0.06;
    if (mouthShut.current) mouthShut.current.visible = open <= 0.06;
    if (mouthOpen.current) mouthOpen.current.scale.set(wide, 0.15 + open, 1);
    if (role === 'singer' && open > 0.5 && t > s.emit) {
      s.emit = t + 0.55 + Math.random() * 0.4;
      o.getWorldPosition(world);
      world.y += 2.2 * scale;
      festivalAudio.emitNote(world);
    }
  });

  const onClick = (e: { delta?: number; stopPropagation: () => void }) => {
    if ((e.delta ?? 0) > 8) return;
    e.stopPropagation();
    st.current.poke = clockRef.current;
    festivalAudio.chirp();
    if (root.current) {
      root.current.getWorldPosition(world);
      world.y += 2 * scale;
    }
    for (let i = 0; i < 5; i++) festivalAudio.emitNote(world);
  };
  /** Twin for the tap-to-twirl gesture: any keyboard activation calls the same poke response. */
  const twirl = () => onClick({ stopPropagation: () => {} });

  const limb = festivalMat(sp.limb === sp.body ? body : sp.limb);
  const e = sp.eye;
  const eyeGeo = useMemo(() => buildEyePairGeometry(e), [e]);
  const cheekGeo = useMemo(() => buildCheeksGeometry(), []);
  const mouthOpenGeo = useMemo(() => buildMouthOpenGeometry(), []);
  const limbColor = sp.limb === sp.body ? body : sp.limb;
  const armLeftGeo = useMemo(() => buildArmGeometry(-1, limbColor), [limbColor]);
  const armRightGeo = useMemo(() => buildArmGeometry(1, limbColor), [limbColor]);
  const micGeo = useMemo(() => buildMicGeometry(), []);
  useEffect(() => () => {
    eyeGeo.dispose(); cheekGeo.dispose(); mouthOpenGeo.dispose(); armLeftGeo.dispose(); armRightGeo.dispose(); micGeo.dispose();
  }, [eyeGeo, cheekGeo, mouthOpenGeo, armLeftGeo, armRightGeo, micGeo]);
  return (
    <group
      ref={(el) => setForwardedRef(ref, root, el)}
      position={position}
      rotation={[0, rotation, 0]}
      scale={scale}
      onClick={onClick}
      userData={{ twirl }}
    >
      {shadow && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[0.75, 20]} />
          <meshBasicMaterial color="#05010f" transparent opacity={0.38} depthWrite={false} />
        </mesh>
      )}
      <group position={[0, 1, 0]}>
        <group ref={rig}>
          <group ref={torso}>
            <group ref={head}>
              <Body type={type} body={body} refs={refs} />
              <group position={[0, fy, fz]}>
                <group ref={eyes}>
                  <mesh geometry={eyeGeo} material={vertexBasicMat} />
                </group>
                <mesh geometry={cheekGeo} material={vertexBodyMat} />
                <mesh ref={mouthShut} geometry={smile} material={basic('#33103f')} position={[0, -0.14, 0.055]} rotation={[0, 0, Math.PI]} scale={[0.12, 0.09, 0.08]} />
                <group ref={mouthOpen} position={[0, -0.2, 0.045]} visible={false}>
                  <mesh geometry={mouthOpenGeo} material={vertexBasicMat} />
                </group>
              </group>
            </group>
          </group>
          {type !== 'bat' &&
            [-1, 1].map((i, n) => (
              <group key={i} ref={(el) => { arms.current[n] = el; }} position={[i * 0.68, 0.0, 0.05]}>
                <mesh geometry={i < 0 ? armLeftGeo : armRightGeo} material={vertexBodyMat} />
                {role === 'singer' && n === 1 && (
                  <group position={[i * 0.12, -0.55, 0.12]} rotation={[Math.PI, 0, 0.5]}>
                    <mesh geometry={micGeo} material={vertexBasicMat} />
                  </group>
                )}
              </group>
            ))}
        </group>
        {!sp.float &&
          [-1, 1].map((i, n) => (
            <mesh key={'foot' + i} ref={(el) => { feet.current[n] = el; }} geometry={sphere} material={limb} position={[i * 0.32, -0.84, 0.12]} scale={[0.21, 0.13, 0.29]} />
          ))}
      </group>
    </group>
  );
});
