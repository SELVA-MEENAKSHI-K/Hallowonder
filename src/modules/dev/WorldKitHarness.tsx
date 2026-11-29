import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneFallback } from '@/three/SceneCanvas';
import { WorldStage, type SceneCtx } from '@/three/world/WorldStage';
import { evenChapters } from '@/three/world/chapters';
import { Rail, type RailKey } from '@/three/world/rail';
import { useRailCamera, type CamOverride } from '@/three/world/useRailCamera';
import { AtmosphereRig, type AtmoKey } from '@/three/world/AtmosphereRig';
import { Pickable, pickableIds } from '@/three/world/Pickable';
import { SignText } from '@/three/world/SignText';
import { CastActor } from '@/three/cast/CastActor';
import { animatedLimit } from '@/three/cast/cast';
import { useCast } from '@/three/cast/useCast';
import type { WalkPlan } from '@/three/cast/walker';
import type { DockAction } from '@/three/world/ActionDock';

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
  /** Ids of the mounted Pickables, and where an object is on screen (page pixels), for tests. */
  pickables: () => string[];
  screenOf: (id: string) => { x: number; y: number } | null;
  highlighted: () => string | null;
  /** Every cast actor in the scene: where it is, which way it faces, whether it is drawn still, and whether it is waving. */
  actors: () => { id: string; x: number; y: number; z: number; heading: number; still: boolean; waving: boolean }[];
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

/** The four touchable things, each with a matching action in the dock. */
const THINGS = [
  { id: 'cube', label: 'Spin the orange cube', pos: [0, 1.2, 0] as [number, number, number] },
  { id: 'orb-gold', label: 'Cheer the gold orb', pos: [-2.2, 2.6, 1.5] as [number, number, number], color: '#ffd24a' },
  { id: 'orb-pink', label: 'Cheer the pink orb', pos: [2.4, 3.1, 0.6] as [number, number, number], color: '#ff9bd0' },
  { id: 'orb-mint', label: 'Cheer the mint orb', pos: [0.4, 3.6, -2] as [number, number, number], color: '#8fe3c0' },
];

interface SceneProps {
  ctx: SceneCtx;
  override: CamOverride | null;
  highlightId: string | null;
  onPick: (id: string) => void;
  onHover: (id: string | null) => void;
}

function HarnessScene({ ctx, override, highlightId, onPick, onHover }: SceneProps) {
  const cube = useRef<THREE.Mesh>(null);
  const frames = useRef(0);
  const latest = useRef({ ctx, highlightId });
  latest.current = { ctx, highlightId };
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const scene = useThree((s) => s.scene);
  const rail = useMemo(() => new Rail(HARNESS_KEYS), []);
  useRailCamera(rail, ctx.smooth, { calm: ctx.calm, override });

  // The cast: ?cast=N shows N actors (none by default, at most 7). They walk and wave around the cube.
  // They are off by default so a walking actor can never get in front of an object under test.
  const wanted = Math.max(0, Math.min(7, Number(new URLSearchParams(window.location.search).get('cast') ?? 0) || 0));
  const cast = useCast({ limit: wanted });
  const plans = useMemo<WalkPlan[]>(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const r = 2.6 + (i % 3) * 0.9;
        const pts = Array.from({ length: 6 }, (_, k) => {
          const a = ((i % 2 ? -1 : 1) * k * Math.PI * 2) / 6 + i * 0.5;
          return [Math.cos(a) * r, 0, Math.sin(a) * r] as [number, number, number];
        });
        return { points: pts, loop: true, pauseSec: 1.2, wave: true };
      }),
    [],
  );
  const animatedCap = animatedLimit(ctx.quality.quality);

  useEffect(() => {
    const dir = new THREE.Vector3();
    const p = new THREE.Vector3();
    window.__hwHarness = {
      progress: () => latest.current.ctx.progress.current,
      smooth: () => latest.current.ctx.smooth.current,
      index: () => latest.current.ctx.index,
      frames: () => frames.current,
      goTo: (i) => latest.current.ctx.goTo(i),
      camera: () => {
        camera.getWorldDirection(dir);
        return { x: camera.position.x, y: camera.position.y, z: camera.position.z, fov: camera.fov, dx: dir.x, dy: dir.y, dz: dir.z };
      },
      pickables: () => pickableIds(),
      highlighted: () => latest.current.highlightId,
      actors: () => {
        const out: ReturnType<HarnessApi['actors']> = [];
        scene.traverse((o) => {
          if (o.userData.actor) out.push({ id: String(o.userData.id), x: o.position.x, y: o.position.y, z: o.position.z, heading: o.rotation.y, still: !!o.userData.still, waving: !!o.userData.waving });
        });
        return out;
      },
      screenOf: (id) => {
        const t = THINGS.find((x) => x.id === id);
        if (!t) return null;
        camera.updateMatrixWorld();
        p.set(t.pos[0], t.pos[1], t.pos[2]).project(camera);
        const rect = document.querySelector('[data-testid=harness-stage] canvas')?.getBoundingClientRect();
        if (!rect) return null;
        return { x: rect.left + ((p.x + 1) / 2) * rect.width, y: rect.top + ((1 - p.y) / 2) * rect.height };
      },
    };
    return () => {
      delete window.__hwHarness;
    };
  }, [camera, size, scene]);

  useFrame(() => {
    frames.current++;
    if (cube.current) cube.current.rotation.y = latest.current.ctx.smooth.current * Math.PI * 4;
  });

  const lit = (id: string) => highlightId === id;
  return (
    <>
      <AtmosphereRig keys={HARNESS_ATMO} smooth={ctx.smooth} starCount={Math.round(900 * ctx.quality.particles)} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[9, 48]} />
        <meshStandardMaterial color="#6fd1a0" roughness={1} />
      </mesh>
      <Pickable id="cube" onPick={onPick} onHover={onHover} position={THINGS[0].pos}>
        <mesh ref={cube} scale={lit('cube') ? 1.18 : 1}>
          <boxGeometry args={[1.6, 1.6, 1.6]} />
          <meshStandardMaterial color="#ffb35c" roughness={0.6} emissive="#ff8a1f" emissiveIntensity={lit('cube') ? 0.6 : 0} />
        </mesh>
      </Pickable>
      {cast.map((m, i) => (
        <CastActor key={m.id} member={m} plan={plans[i]} offsetSec={i * 2.5} animated={i < animatedCap} scale={0.9} />
      ))}
      <SignText position={[0, 2.9, 3]} fontSize={0.34} maxWidth={6}>
        {'World kit sign\nFredoka, loaded locally'}
      </SignText>
      {THINGS.slice(1).map((t) => (
        <Pickable key={t.id} id={t.id} onPick={onPick} onHover={onHover} position={t.pos}>
          <mesh scale={lit(t.id) ? 1.5 : 1}>
            <sphereGeometry args={[0.28, 20, 14]} />
            <meshStandardMaterial color={t.color} emissive={t.color} emissiveIntensity={lit(t.id) ? 5 : 3.2} />
          </mesh>
        </Pickable>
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
  const [picked, setPicked] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const actions: DockAction[] = THINGS.map((t) => ({ id: t.id, group: 'Things to touch', label: t.label, onPress: () => setPicked(t.id) }));
  return (
    <div>
      <WorldStage
        testId="harness-stage"
        label="Development reference scene for the world kit: an orange cube and three glowing orbs among pillars, seen from four stops as you scroll."
        chapters={chapters}
        trackSvh={[300, 240]}
        actions={actions}
        onHighlight={setHighlight}
        fallback={<SceneFallback emojis={['🧪']} text="The 3D reference scene is resting on this device." from="#241a6b" to="#7c4dff" />}
        scene={(ctx) => <HarnessScene ctx={ctx} override={fly ? FLY_TO_CUBE : null} highlightId={highlight} onPick={setPicked} onHover={setHighlight} />}
        hud={({ index, chapters: cs }) => (
          <div className="absolute left-3 top-3 flex flex-col gap-2">
            <div className="glass-dark pointer-events-auto px-4 py-2">
              <p className="font-display text-xs font-bold uppercase tracking-widest text-gold">Development harness</p>
              <p className="text-lg font-bold" data-testid="harness-chapter">{cs[index]?.label}</p>
              <p className="text-sm" data-testid="harness-picked">{picked ? `Last touched: ${picked}` : 'Touch something'}</p>
            </div>
            <button type="button" className="btn btn-secondary pointer-events-auto self-start" aria-pressed={fly} onClick={() => setFly((f) => !f)} data-testid="harness-fly">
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
