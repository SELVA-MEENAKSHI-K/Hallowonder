import { forwardRef, useMemo, useRef, type ForwardedRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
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

function Body({ type, body, refs }: { type: FestivalSpecies; body: string; refs: WingRefs }) {
  const m = festivalMat(body, type === 'ghost' ? 0.32 : 0.16);
  if (type === 'pumpkin') {
    return (
      <>
        <M g={pumpkinGeo} m={m} s={[0.86, 0.74, 0.8]} />
        <M g={cyl} m={festivalMat('#5b8f3a')} p={[0.03, 0.82, 0]} s={[0.08, 0.28, 0.08]} r={[0, 0, -0.3]} />
        <M m={festivalMat('#7ccf55')} p={[0.26, 0.75, 0]} s={[0.24, 0.04, 0.13]} r={[0, 0, -0.35]} />
      </>
    );
  }
  if (type === 'ghost') return <M g={ghostGeo} m={m} s={[0.95, 0.98, 0.9]} />;
  if (type === 'cat') {
    return (
      <>
        <M m={m} s={[0.74, 0.72, 0.68]} p={[0, 0.05, 0]} />
        {[-1, 1].map((i) => (
          <group key={i} position={[i * 0.45, 0.65, 0]} rotation={[0, 0, -i * 0.45]}>
            <M g={cone} m={m} s={[0.24, 0.45, 0.16]} />
            <M g={cone} m={festivalMat('#ff8fc0', 0.3)} p={[0, -0.03, 0.08]} s={[0.12, 0.26, 0.08]} />
          </group>
        ))}
        <group position={[0.08, 0.76, 0]} rotation={[0, 0, -0.2]}>
          <M g={cyl} m={festivalMat('#251a45')} s={[0.55, 0.05, 0.55]} />
          <M g={cone} m={festivalMat('#251a45')} p={[0, 0.36, 0]} s={[0.32, 0.72, 0.32]} />
          <M g={torus} m={festivalMat('#ffcb3d', 0.7)} p={[0, 0.1, 0]} s={0.28} r={[Math.PI / 2, 0, 0]} />
        </group>
        <M g={capsule} m={m} p={[0.55, -0.35, -0.5]} s={[0.1, 0.22, 0.1]} r={[0.5, 0, -0.9]} />
      </>
    );
  }
  if (type === 'bat') {
    return (
      <>
        <M m={m} s={[0.68, 0.7, 0.62]} />
        {[-1, 1].map((i) => (
          <M key={i} g={cone} m={m} p={[i * 0.34, 0.68, 0]} s={[0.18, 0.46, 0.12]} r={[0, 0, -i * 0.4]} />
        ))}
        {[-1, 1].map((i) => (
          <group key={'w' + i} ref={(el) => { refs.wings[i < 0 ? 0 : 1] = el; }} position={[i * 0.5, 0.1, -0.2]}>
            {([[0.45, 0.14, 0.46, 0.28], [0.9, 0.06, 0.34, 0.22], [1.22, -0.06, 0.24, 0.15]] as const).map(([x, y, w, h], k) => (
              <M key={k} m={festivalMat('#6b37c9', 0.3)} p={[i * x, y, 0]} s={[w, h, 0.04]} r={[0, 0, i * (0.2 - k * 0.25)]} />
            ))}
          </group>
        ))}
        {[-1, 1].map((i) => (
          <M key={'f' + i} g={cone} m={basic('#ffffff')} p={[i * 0.09, -0.27, 0.6]} s={[0.04, 0.1, 0.03]} r={[Math.PI, 0, 0]} />
        ))}
      </>
    );
  }
  if (type === 'sprout') {
    return (
      <>
        <M m={m} s={[0.72, 0.84, 0.66]} />
        {[-1, 1].map((i) => (
          <M key={i} g={cone} m={festivalMat('#ffd35c', 0.35)} p={[i * 0.4, 0.82, 0]} s={[0.13, 0.4, 0.13]} r={[0, 0, -i * 0.45]} />
        ))}
        <M m={festivalMat('#c9ffb0', 0.15)} p={[0, -0.38, 0.4]} s={[0.4, 0.3, 0.3]} />
        {([[-0.45, 0.3, 0.45], [0.5, -0.1, 0.42], [0.38, 0.5, 0.42]] as const).map((p, i) => (
          <M key={i} g={lowSphere} m={festivalMat('#38a653')} p={p as V3} s={0.09} />
        ))}
      </>
    );
  }
  if (type === 'mummy') {
    return (
      <>
        <M m={m} s={[0.7, 0.8, 0.65]} />
        {([[0.56, 0.5, 0.18], [-0.02, 0.7, -0.14], [-0.34, 0.65, 0.16], [-0.57, 0.5, -0.1]] as const).map(([y, r, t], i) => (
          <M key={i} g={torus} m={festivalMat('#cbb98e')} p={[0, y, 0]} s={[r, r * 0.93, 0.42]} r={[Math.PI / 2 + t, t * 0.5, 0]} />
        ))}
      </>
    );
  }
  // puff (spider-like)
  return (
    <>
      <M m={m} s={0.7} />
      {Array.from({ length: 26 }, (_, i) => {
        const y = 1 - (i / 25) * 2;
        const r = Math.sqrt(1 - y * y);
        const a = i * 2.4;
        const z = Math.sin(a) * r;
        if (z > 0.4 && y < 0.6) return null;
        return <M key={i} g={lowSphere} m={m} p={[Math.cos(a) * r * 0.62, y * 0.62, z * 0.62]} s={0.22} />;
      })}
      {[-1, 1].map((i) => (
        <group key={i} position={[i * 0.28, 0.78, 0]} rotation={[0, 0, -i * 0.35]}>
          <M g={cyl} m={festivalMat('#ffd1e8')} s={[0.025, 0.4, 0.025]} />
          <M g={lowSphere} m={festivalMat('#fff27a', 1.6)} p={[0, 0.25, 0]} s={0.1} />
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
                  {[-1, 1].map((i) => (
                    <group key={i} position={[i * 0.25, 0.08, -0.04]}>
                      <M m={festivalMat('#ffffff', 0.5, 0.25)} s={[e, e * 1.12, e * 0.55]} />
                      <M m={festivalMat('#1b0a33', 0.1, 0.1)} p={[-i * 0.015, -0.01, e * 0.4]} s={[e * 0.66, e * 0.76, e * 0.3]} />
                      <M g={lowSphere} m={basic('#ffffff')} p={[0.04, 0.06, e * 0.7]} s={e * 0.24} />
                      <M g={lowSphere} m={basic('#ffffff')} p={[-0.045, -0.05, e * 0.7]} s={e * 0.11} />
                    </group>
                  ))}
                </group>
                {[-1, 1].map((i) => (
                  <M key={'c' + i} g={lowSphere} m={festivalMat('#ff5f8f', 0.55)} p={[i * 0.43, -0.12, -0.09]} s={[0.1, 0.065, 0.03]} r={[0, i * 0.55, 0]} />
                ))}
                <mesh ref={mouthShut} geometry={smile} material={basic('#33103f')} position={[0, -0.14, 0.055]} rotation={[0, 0, Math.PI]} scale={[0.12, 0.09, 0.08]} />
                <group ref={mouthOpen} position={[0, -0.2, 0.045]} visible={false}>
                  <M m={basic('#2c0a35')} s={[0.11, 0.13, 0.05]} />
                  <M g={lowSphere} m={basic('#ff6d8b')} p={[0, -0.055, 0.032]} s={[0.07, 0.045, 0.025]} />
                </group>
              </group>
            </group>
          </group>
          {type !== 'bat' &&
            [-1, 1].map((i, n) => (
              <group key={i} ref={(el) => { arms.current[n] = el; }} position={[i * 0.68, 0.0, 0.05]}>
                <M g={capsule} m={limb} p={[i * 0.07, -0.24, 0]} s={0.11} r={[0, 0, i * 0.28]} />
                <M g={lowSphere} m={limb} p={[i * 0.15, -0.5, 0]} s={0.15} />
                {role === 'singer' && n === 1 && (
                  <group position={[i * 0.12, -0.55, 0.12]} rotation={[Math.PI, 0, 0.5]}>
                    <M g={cyl} m={festivalMat('#32264f', 0.1, 0.3)} s={[0.045, 0.34, 0.045]} />
                    <M g={lowSphere} m={festivalMat('#ffd76a', 0.8, 0.3)} p={[0, 0.22, 0]} s={0.12} />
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
