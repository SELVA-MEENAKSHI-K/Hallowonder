import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneFallback } from '@/three/SceneCanvas';
import { WorldStage, type SceneCtx } from '@/three/world/WorldStage';
import { evenChapters } from '@/three/world/chapters';
import { Rail, type RailKey } from '@/three/world/rail';
import { useRailCamera, type CamOverride } from '@/three/world/useRailCamera';
import { AtmosphereRig, type AtmoKey } from '@/three/world/AtmosphereRig';

/**
 * DEVELOPMENT ONLY. A neutral reference scene that exercises the world kit on its own, so the kit can be tested and
 * measured without any module. It is available on the dev server and in a separate harness build, and is NOT part of
 * the production build. It is not a module scene.
 */
export interface HarnessApi {
  progress: () => number;
  smooth: () => number;
  index: () => number;
  frames: () => number;
  goTo: (i: number) => void;
  /** Camera position, field of view and facing, for tests. */
  camera: () => { x: number; y: number; z: number; fov: number; dx: number; dy: number; dz: number };
}
declare global {
  interface Window {
    __hwHarness?: HarnessApi;
  }
}

/** Four stops around the cube. Exported so tests and the page agree on them. */
export const HARNESS_KEYS: RailKey[] = [
  { at: 0, pos: [0, 3, 10], look: [0, 1.2, 0], fov: 50 },
  { at: 1 / 3, pos: [7, 2.5, 6], look: [0, 1.2, 0], fov: 50 },
  { at: 2 / 3, pos: [0, 6, 5], look: [0, 1, 0], fov: 56 },
  { at: 1, pos: [-6, 1.8, 4], look: [0, 1.4, 0], fov: 46 },
];
const FLY_TO_CUBE: CamOverride = { pos: [0.6, 1.7, 3.4], look: [0, 1.2, 0], fov: 62 };

/** Four very different skies, one per stop, so blending is easy to see: dusk, teal night, golden dawn, deep night. */
const key = (at: number, k: Omit<AtmoKey, 'at'>): AtmoKey => ({ at, ...k });
export const HARNESS_ATMO: AtmoKey[] = [
  key(0, { skyTop: '#2b1a73', skyMid: '#a24a9c', skyBottom: '#ffb070', fog: '#8a4a8c', fogNear: 14, fogFar: 60, hemiSky: '#ffd0c0', hemiGround: '#4a2a7a', hemiI: 0.9, key: '#ffc890', keyI: 1.5, keyPos: [-8, 5, 8], stars: 0.15, sun: { pos: [-40, 12, -70], color: '#ffd9a0', scale: 5, opacity: 1 } }),
  key(1 / 3, { skyTop: '#031a2e', skyMid: '#0f5a7a', skyBottom: '#3fd0b0', fog: '#0f4a66', fogNear: 12, fogFar: 50, hemiSky: '#a0e8e0', hemiGround: '#0a2a4a', hemiI: 0.7, key: '#a8f0e8', keyI: 1.1, keyPos: [8, 9, 4], stars: 0.8, sun: { pos: [30, 28, -72], color: '#e8fff4', scale: 3.4, opacity: 1 } }),
  key(2 / 3, { skyTop: '#3a2a8c', skyMid: '#e8709a', skyBottom: '#ffe0a8', fog: '#e8a0b0', fogNear: 18, fogFar: 70, hemiSky: '#fff0d8', hemiGround: '#8a5aa0', hemiI: 1.0, key: '#fff0c0', keyI: 1.8, keyPos: [2, 14, 6], stars: 0.1, sun: { pos: [10, 8, -75], color: '#fff0b0', scale: 6, opacity: 1 } }),
  key(1, { skyTop: '#02010f', skyMid: '#140a48', skyBottom: '#3a2a8c', fog: '#150d45', fogNear: 10, fogFar: 45, hemiSky: '#8f86ff', hemiGround: '#1a0f50', hemiI: 0.6, key: '#aab8ff', keyI: 1.0, keyPos: [-6, 12, 8], stars: 1, sun: { pos: [-28, 30, -68], color: '#fff1c7', scale: 3.2, opacity: 1 } }),
];

const PILLARS: [number, number, number][] = [[-4, 0, -2], [4, 0, -3], [-3, 0, 4], [3.5, 0, 3], [0, 0, -5], [-6, 0, 0], [6, 0, 0.5]];

function HarnessScene({ ctx, override }: { ctx: SceneCtx; override: CamOverride | null }) {
  const cube = useRef<THREE.Mesh>(null);
  const frames = useRef(0);
  const latest = useRef(ctx);
  latest.current = ctx;
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const rail = useMemo(() => new Rail(HARNESS_KEYS), []);
  useRailCamera(rail, ctx.smooth, { calm: ctx.calm, override });

  useEffect(() => {
    const dir = new THREE.Vector3();
    window.__hwHarness = {
      progress: () => latest.current.progress.current,
      smooth: () => latest.current.smooth.current,
      index: () => latest.current.index,
      frames: () => frames.current,
      goTo: (i) => latest.current.goTo(i),
      camera: () => {
        camera.getWorldDirection(dir);
        return { x: camera.position.x, y: camera.position.y, z: camera.position.z, fov: camera.fov, dx: dir.x, dy: dir.y, dz: dir.z };
      },
    };
    return () => {
      delete window.__hwHarness;
    };
  }, [camera]);

  useFrame(() => {
    frames.current++;
    if (cube.current) cube.current.rotation.y = latest.current.smooth.current * Math.PI * 4;
  });

  return (
    <>
      <AtmosphereRig keys={HARNESS_ATMO} smooth={ctx.smooth} starCount={Math.round(900 * ctx.quality.particles)} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[9, 48]} />
        <meshStandardMaterial color="#6fd1a0" roughness={1} />
      </mesh>
      <mesh ref={cube} position={[0, 1.2, 0]}>
        <boxGeometry args={[1.6, 1.6, 1.6]} />
        <meshStandardMaterial color="#ffb35c" roughness={0.6} />
      </mesh>
      {/* glowing orbs: bright enough to bloom */}
      {([[-2.2, 2.6, 1.5, '#ffd24a'], [2.4, 3.1, 0.6, '#ff9bd0'], [0.4, 3.6, -2, '#8fe3c0']] as const).map(([x, y, z, c]) => (
        <mesh key={c} position={[x, y, z]}>
          <sphereGeometry args={[0.28, 20, 14]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={3.2} />
        </mesh>
      ))}
      {PILLARS.map((p, i) => (
        <mesh key={i} position={[p[0], 1 + (i % 3) * 0.4, p[2]]}>
          <cylinderGeometry args={[0.35, 0.45, 2 + (i % 3) * 0.8, 12]} />
          <meshStandardMaterial color={['#b9a4ff', '#ff9bd0', '#8fe3c0'][i % 3]} roughness={0.7} />
        </mesh>
      ))}
    </>
  );
}

export default function WorldKitHarness() {
  const chapters = useMemo(
    () => evenChapters([{ id: 'first', label: 'First stop' }, { id: 'second', label: 'Second stop' }, { id: 'third', label: 'Third stop' }, { id: 'fourth', label: 'Fourth stop' }]),
    [],
  );
  const [fly, setFly] = useState(false);
  return (
    <div>
      <WorldStage
        testId="harness-stage"
        label="Development reference scene for the world kit: an orange cube among pillars, seen from four stops as you scroll."
        chapters={chapters}
        trackSvh={[300, 240]}
        fallback={<SceneFallback emojis={['🧪']} text="The 3D reference scene is resting on this device." from="#241a6b" to="#7c4dff" />}
        scene={(ctx) => <HarnessScene ctx={ctx} override={fly ? FLY_TO_CUBE : null} />}
        hud={({ index, chapters: cs }) => (
          <div className="absolute left-3 top-3 flex flex-col gap-2">
            <div className="glass-dark pointer-events-auto px-4 py-2">
              <p className="font-display text-xs font-bold uppercase tracking-widest text-gold">Development harness</p>
              <p className="text-lg font-bold" data-testid="harness-chapter">{cs[index]?.label}</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm pointer-events-auto self-start" aria-pressed={fly} onClick={() => setFly((f) => !f)} data-testid="harness-fly">
              {fly ? 'Return to the path' : 'Fly to the cube'}
            </button>
          </div>
        )}
      />
      <section className="mx-auto max-w-3xl px-4 py-24 text-center" style={{ minHeight: '120svh' }} data-testid="harness-below">
        <h2 className="text-3xl font-extrabold">Below the stage</h2>
        <p className="mt-3 text-lg">Scrolling here moves the stage out of view, so the kit can be checked for pausing.</p>
      </section>
    </div>
  );
}
