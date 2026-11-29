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
import { HarnessScenery } from './HarnessScenery';
import { SIGN_TEXT_AT, SIGN_TURN } from './harnessBuilders';
import { HarnessPumpkin } from './HarnessPumpkin';
import { HarnessWishingStar } from './HarnessWishingStar';
import { HarnessPaperLantern } from './HarnessPaperLantern';
import { HarnessFireflyJar } from './HarnessFireflyJar';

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
  { at: 0, pos: [1.6, 2.7, 9.6], look: [-0.2, 1.9, 0], fov: 48 },
  { at: 1 / 3, pos: [6.8, 2.3, 5.8], look: [-0.6, 1.8, -0.4], fov: 48 },
  { at: 2 / 3, pos: [-1, 6.6, 6.6], look: [0, 1.2, -0.5], fov: 54 },
  { at: 1, pos: [-6.6, 1.9, 4.6], look: [0.4, 1.8, -0.4], fov: 46 },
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


/** The four touchable things, each with a matching action in the dock. */
const THINGS = [
  { id: 'cube', label: 'Spin the pumpkin lantern', pos: [0, 1.2, 0] as [number, number, number] },
  { id: 'orb-gold', label: 'Cheer the wishing star', pos: [-2.2, 2.6, 1.5] as [number, number, number], color: '#ffd24a' },
  { id: 'orb-pink', label: 'Cheer the paper lantern', pos: [2.4, 3.1, 0.6] as [number, number, number], color: '#ff9bd0' },
  { id: 'orb-mint', label: 'Cheer the firefly jar', pos: [0.4, 3.6, -2] as [number, number, number], color: '#8fe3c0' },
];

interface SceneProps {
  ctx: SceneCtx;
  override: CamOverride | null;
  highlightId: string | null;
  onPick: (id: string) => void;
  onHover: (id: string | null) => void;
}

function HarnessScene({ ctx, override, highlightId, onPick, onHover }: SceneProps) {
  const frames = useRef(0);
  const glow = useMemo(() => makeGlow(), []);
  useEffect(() => () => glow.dispose(), [glow]);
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
  });

  const lit = (id: string) => highlightId === id;
  const quality = ctx.quality.quality;
  return (
    <>
      <AtmosphereRig keys={HARNESS_ATMO} smooth={ctx.smooth} starCount={Math.round(900 * ctx.quality.particles)} shadows={quality === 'high'} />
      <HarnessScenery quality={quality} calm={ctx.calm} particles={ctx.quality.particles} glow={glow} />
      {/* the pumpkin's own warm light, so the pedestal and the path glow around it */}
      <pointLight position={[0, 1.4, 1.1]} color="#ffa24a" intensity={14} distance={9} decay={2} />
      <Pickable id="cube" onPick={onPick} onHover={onHover} position={THINGS[0].pos}>
        <HarnessPumpkin lit={lit('cube')} smooth={ctx.smooth} calm={ctx.calm} />
      </Pickable>
      {cast.map((m, i) => (
        <CastActor key={m.id} member={m} plan={plans[i]} offsetSec={i * 2.5} animated={i < animatedCap} scale={0.9} />
      ))}
      <SignText position={SIGN_TEXT_AT} rotation={[0, SIGN_TURN, 0]} fontSize={0.19} maxWidth={2.3} color="#fff7e0" outlineColor="#5a2e12">
        {'Moonlit Hollow\nWorld kit test scene'}
      </SignText>
      <Pickable id="orb-gold" onPick={onPick} onHover={onHover} position={THINGS[1].pos}>
        <HarnessWishingStar lit={lit('orb-gold')} calm={ctx.calm} glow={glow} phase={0} />
      </Pickable>
      <Pickable id="orb-pink" onPick={onPick} onHover={onHover} position={THINGS[2].pos}>
        <HarnessPaperLantern lit={lit('orb-pink')} calm={ctx.calm} glow={glow} phase={1.7} />
      </Pickable>
      <Pickable id="orb-mint" onPick={onPick} onHover={onHover} position={THINGS[3].pos}>
        <HarnessFireflyJar lit={lit('orb-mint')} calm={ctx.calm} glow={glow} phase={3.1} />
      </Pickable>
    </>
  );
}

/** A soft round gradient used for glows and soft shadows. 64 px, made once per scene. */
function makeGlow(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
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
        label="Development reference scene for the world kit: a moonlit hollow with a glowing pumpkin lantern on a stone pedestal, a wishing star, a paper lantern and a jar of fireflies, among hills, a crooked house and a friendly forest, seen from four stops as you scroll."
        chapters={chapters}
        trackSvh={[300, 240]}
        actions={actions}
        onHighlight={setHighlight}
        shadows
        fallback={<SceneFallback emojis={['🧪']} text="The 3D reference scene is resting on this device." from="#241a6b" to="#7c4dff" />}
        scene={(ctx) => <HarnessScene ctx={ctx} override={fly ? FLY_TO_CUBE : null} highlightId={highlight} onPick={setPicked} onHover={setHighlight} />}
        hud={({ index, chapters: cs }) => (
          <div className="absolute left-2 top-2 flex max-w-[62%] flex-col items-start gap-1.5 sm:left-3 sm:top-3">
            <div className="glass-dark pointer-events-auto rounded-full px-3 py-1.5 text-xs leading-snug">
              <p>
                <span className="font-display font-bold uppercase tracking-wider text-gold">Dev scene</span>
                <span aria-hidden="true"> · </span>
                <span className="font-bold" data-testid="harness-chapter">{cs[index]?.label}</span>
              </p>
              <p className="opacity-90" data-testid="harness-picked">{picked ? `Last touched: ${picked}` : 'Touch something'}</p>
            </div>
            <button type="button" className="btn btn-secondary pointer-events-auto self-start text-sm" aria-pressed={fly} onClick={() => setFly((f) => !f)} data-testid="harness-fly">
              {fly ? 'Back to the path' : 'Fly to the pumpkin'}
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
