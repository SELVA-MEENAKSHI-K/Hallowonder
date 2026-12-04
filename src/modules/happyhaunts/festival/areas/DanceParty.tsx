import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import { festivalAudio } from '@/services/audio/festivalEngine';
import { FestivalCreature, festivalMat, type FestivalMove } from '@/three/FestivalCreature';
import { Beam, Halo } from '../world/Effects';
import { Bulbs, catenary, lanternGeo, JackPumpkin } from '../world/Props';
import { LAYOUT } from '../layout';

// Note: the floating-note sprite renderer (`Notes`, in `../world/Effects`) is mounted once at the
// festival root (see `FestivalHarness`/the eventual `HappyHaunts.tsx`), not per-area, since its queue
// is global to the whole festival (populated by `festivalAudio.emitNote` from any area).

/**
 * Dance Party: a colour-reactive 121-tile light-up floor you can tap to send a ripple, a spinning
 * jack-o'-lantern disco ball, 4 light posts with colour beams, and a ring of dancers around a lead duo.
 * Ported from `happyhaunts-source/src/scenes/DanceParty.jsx`. `active` gates the reflector/heaviest
 * visuals; `low` (device-tiered) disables the real-time floor reflection per PF1/PF4.
 */

const N = 11;
const SIZE = 1.7;

export interface DanceFloorHandle {
  /** Triggers the same ripple a tap on tile index `i` (0..N*N-1) would. Used by the HUD's keyboard twin. */
  tapTile: (i: number) => void;
}

function Floor({ active, low, onReady }: { active: boolean; low: boolean; onReady?: (h: DanceFloorHandle) => void }) {
  const r = useRef<THREE.InstancedMesh>(null);
  const wave = useRef({ x: 0, z: 0, t: -99 });
  const clk = useRef(0);
  const tmp = useMemo(() => new THREE.Color(), []);
  const cols = useMemo(() => ['#ff3d9a', '#7a4dff', '#27d6ff', '#ffb52e', '#4dff9e'].map((c) => new THREE.Color(c)), []);
  const ready = useRef(false);

  useEffect(() => {
    onReady?.({
      tapTile: (i) => {
        const x = (i % N) - 5;
        const z = Math.floor(i / N) - 5;
        wave.current = { x, z, t: clk.current };
        festivalAudio.chirp();
      },
    });
  }, [onReady]);

  useFrame(({ clock }) => {
    const m = r.current;
    if (!m) return;
    if (!ready.current) {
      const o = new THREE.Object3D();
      for (let i = 0; i < N * N; i++) {
        o.position.set((i % N) - 5, 0, Math.floor(i / N) - 5);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.scale.set(SIZE, 1, SIZE);
      m.computeBoundingSphere();
      ready.current = true;
    }
    const b = festivalAudio.beat();
    const bi = Math.floor(b);
    const k = festivalAudio.kick();
    const mode = Math.floor(b / 16) % 3;
    clk.current = clock.elapsedTime;
    const w = wave.current;
    const age = clock.elapsedTime - w.t;
    for (let i = 0; i < N * N; i++) {
      const x = (i % N) - 5;
      const z = Math.floor(i / N) - 5;
      const d = Math.hypot(x, z);
      let ci: number;
      let lv: number;
      if (mode === 0) { ci = Math.floor(d - b + 100); lv = Math.floor(d - bi + 100) % 3 === 0 ? 1 : 0.22; }
      else if (mode === 1) { ci = bi + ((x + z) & 1); lv = (x + z + bi) & 1 ? 0.18 + k * 0.7 : 0.12; }
      else { const a = Math.atan2(z, x); ci = Math.floor((a / 6.283 + 0.5) * 10 + d * 0.4 - b); lv = 0.2 + 0.7 * Math.max(0, Math.sin(a * 3 - (b * Math.PI) / 2 + d * 0.5)); }
      if (age < 2) { const q = Math.exp(-Math.pow(Math.hypot(x - w.x, z - w.z) - age * 9, 2)); lv += q * 1.8; }
      m.setColorAt(i, tmp.copy(cols[((ci % 5) + 5) % 5]).multiplyScalar(lv * 1.25));
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  const onFloorClick = (e: { delta: number; instanceId?: number; point: THREE.Vector3 }) => {
    if (e.delta > 8) return;
    const i = e.instanceId;
    if (i == null) return;
    wave.current = { x: (i % N) - 5, z: Math.floor(i / N) - 5, t: clk.current };
    festivalAudio.chirp();
    festivalAudio.emitNote(e.point);
  };

  return (
    <group>
      <mesh material={festivalMat('#1a0e3a', 0.2, 0.3)} position={[0, 0.17, 0]} receiveShadow>
        <boxGeometry args={[N * SIZE + 0.9, 0.34, N * SIZE + 0.9]} />
      </mesh>
      {!low && active && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.35, 0]}>
          <planeGeometry args={[N * SIZE, N * SIZE]} />
          <MeshReflectorMaterial resolution={512} blur={[200, 80]} mixBlur={0.8} mixStrength={5} mirror={0.7} color="#2a1858" metalness={0.5} roughness={0.7} />
        </mesh>
      )}
      <instancedMesh ref={r} args={[undefined, undefined, N * N]} position={[0, 0.38, 0]} onClick={onFloorClick}>
        <boxGeometry args={[0.9, 0.04, 0.9]} />
        <meshBasicMaterial transparent opacity={0.78} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

function DiscoPumpkin() {
  const r = useRef<THREE.Group>(null);
  const dots = useRef<THREE.InstancedMesh>(null);
  const d = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ a: i * 2.4, r: 1.5 + (i % 17) * 0.65 })), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = festivalAudio.kick();
    if (r.current) { r.current.rotation.y = t * 0.8; r.current.scale.setScalar(1.35 + k * 0.14); }
    if (!dots.current) return;
    d.forEach((p, i) => {
      o.position.set(Math.cos(p.a + t * 0.55) * p.r, 0.43, Math.sin(p.a + t * 0.55) * p.r);
      o.rotation.x = -Math.PI / 2;
      o.scale.setScalar(0.12 + k * 0.1);
      o.updateMatrix();
      dots.current!.setMatrixAt(i, o.matrix);
      dots.current!.setColorAt(i, c.setHSL((i * 0.07 + t * 0.05) % 1, 1, 0.75));
    });
    dots.current.instanceMatrix.needsUpdate = true;
    if (dots.current.instanceColor) dots.current.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <group ref={r} position={[0, 10.2, 0]}>
        <mesh geometry={lanternGeo}>
          <meshStandardMaterial color="#ffb347" metalness={0.65} roughness={0.2} emissive="#ff6a00" emissiveIntensity={0.7} flatShading />
        </mesh>
      </group>
      <Halo color="#ffa040" position={[0, 10.2, 0]} size={9} opacity={0.55} beat={0.3} />
      <instancedMesh ref={dots} args={[undefined, undefined, 70]} frustumCulled={false}>
        <circleGeometry args={[1, 14]} />
        <meshBasicMaterial transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </>
  );
}

const CREW: [FestivalCreatureType, string | undefined][] = [
  ['pumpkin', undefined],
  ['ghost', '#ffd9f4'],
  ['cat', undefined],
  ['sprout', undefined],
  ['puff', undefined],
  ['mummy', undefined],
  ['bat', undefined],
  ['pumpkin', '#ffd23f'],
];
type FestivalCreatureType = 'pumpkin' | 'ghost' | 'cat' | 'bat' | 'sprout' | 'mummy' | 'puff';

export interface DancePartyProps {
  active: boolean;
  low: boolean;
  /** Reports a handle so the HUD can offer a keyboard twin for "tap a tile". */
  onFloorReady?: (h: DanceFloorHandle) => void;
}

export function DanceParty({ active, low, onFloorReady }: DancePartyProps) {
  const a = LAYOUT.dance;
  const ring = useRef<(THREE.Group | null)[]>([]);
  const spin = useRef(0);
  useFrame((_, dt) => {
    const b = festivalAudio.beat();
    const sec = Math.floor(b / 32) % 3;
    const k = 1 - Math.exp(-2.5 * Math.min(dt, 0.05));
    spin.current += dt * 0.35;
    ring.current.forEach((g, i) => {
      if (!g) return;
      let x: number, z: number, ry: number;
      if (sec === 0) { const q = (i / 8) * 6.283 + spin.current; x = Math.cos(q) * 6.3; z = Math.sin(q) * 6.3; ry = Math.atan2(-x, -z); }
      else if (sec === 1) {
        const pair = Math.floor(i / 2);
        const s = i % 2 ? 1 : -1;
        const px = pair % 2 ? 4.2 : -4.2;
        const pz = pair < 2 ? 3.4 : -3.6;
        x = px + s * (1.4 + Math.sin((b * Math.PI) / 2) * 0.35);
        z = pz;
        ry = -s * 1.1;
      } else { x = ((i % 4) - 1.5) * 3.4 + (i < 4 ? 0 : 1.2); z = i < 4 ? 3.6 : -2.4; ry = 0; }
      g.position.x += (x - g.position.x) * k;
      g.position.z += (z - g.position.z) * k;
      let diff = ry - g.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      g.rotation.y += diff * k;
    });
  });
  const posts: [number, number][] = [[-10.4, -10.4], [10.4, -10.4], [10.4, 10.4], [-10.4, 10.4]];
  const lights = useMemo(
    () => posts.flatMap(([x, z], i) => { const [nx, nz] = posts[(i + 1) % 4]; return catenary([x, 8, z], [nx, 8, nz], 22, 1.7); }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const crewMove = (i: number) => (bar: number): FestivalMove => {
    const sec = Math.floor(bar / 8) % 3;
    if (sec === 0) return (['bounce', 'wave'] as const)[Math.floor(bar / 4) % 2];
    if (sec === 1) return (['clap', 'sway'] as const)[(Math.floor(bar / 2) + Math.floor(i / 2)) % 2];
    return FESTIVAL_MOVES_SUBSET[Math.floor(bar / 2) % 4];
  };
  const leadMove = (bar: number): FestivalMove => (['spin', 'point', 'jump', 'shimmy'] as const)[Math.floor(bar / 4) % 4];

  return (
    <group visible={active} position={a.pos} rotation={[0, a.rot, 0]}>
      <Floor active={active} low={low} onReady={onFloorReady} />
      <DiscoPumpkin />
      {posts.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh material={festivalMat('#6b3cc2', 0.3)} position={[0, 4, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.32, 8, 12]} />
          </mesh>
          <JackPumpkin position={[0, 8.8, 0]} size={0.85} face={i} phase={i} float={0.1} rotation={Math.atan2(-x, -z)} />
          <Beam position={[0, 8.1, 0]} color={(['#ff4fa8', '#58d6ff', '#ffd34d', '#8dff9a'] as const)[i]} length={13} width={2.2} phase={i * 1.6} swing={0.35} base={[z > 0 ? 0.75 : -0.75, x > 0 ? -0.75 : 0.75]} />
        </group>
      ))}
      <Bulbs points={lights} />
      <pointLight position={[0, 6, 0]} color="#c36bff" intensity={70} distance={26} />
      <group position={[0, 0.4, 0]}>
        <FestivalCreature type="puff" color="#ff5fb0" position={[-1.25, 0, 0.3]} rotation={0.2} scale={1.3} move={leadMove} />
        <FestivalCreature type="sprout" position={[1.25, 0, 0.3]} rotation={-0.2} scale={1.3} seed={1} move={leadMove} />
        {CREW.map(([t, c], i) => (
          <group key={i} ref={(el) => { ring.current[i] = el; }} position={[Math.cos((i / 8) * 6.283) * 6.3, 0, Math.sin((i / 8) * 6.283) * 6.3]}>
            <FestivalCreature type={t} color={c} seed={i} move={crewMove(i)} />
          </group>
        ))}
      </group>
      <FestivalCreature type="ghost" color="#c9f6ff" role="player" position={[0, 2.4, -12.3]} scale={1.3} shadow={false} />
      <group position={[0, 0, -11.3]}>
        <mesh material={festivalMat('#34206b', 0.3)} position={[0, 1.4, 0]}>
          <boxGeometry args={[6.4, 2.8, 1.4]} />
        </mesh>
        <Bulbs points={Array.from({ length: 15 }, (_, i) => [-2.8 + i * 0.4, 2.5, 0.75])} size={0.12} />
        {[-1.6, 1.6].map((x) => (
          <mesh key={x} material={festivalMat('#58d6ff', 0.8)} position={[x, 2.9, 0]}>
            <cylinderGeometry args={[0.85, 0.85, 0.15, 30]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const FESTIVAL_MOVES_SUBSET = ['point', 'jump', 'spin', 'clap'] as const satisfies readonly FestivalMove[];
