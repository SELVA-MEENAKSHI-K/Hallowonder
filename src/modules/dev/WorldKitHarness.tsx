import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneFallback } from '@/three/SceneCanvas';
import { WorldStage, type SceneCtx } from '@/three/world/WorldStage';
import { evenChapters } from '@/three/world/chapters';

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
}
declare global {
  interface Window {
    __hwHarness?: HarnessApi;
  }
}

function HarnessScene({ ctx }: { ctx: SceneCtx }) {
  const cube = useRef<THREE.Mesh>(null);
  const frames = useRef(0);
  const latest = useRef(ctx);
  latest.current = ctx;

  useEffect(() => {
    window.__hwHarness = {
      progress: () => latest.current.progress.current,
      smooth: () => latest.current.smooth.current,
      index: () => latest.current.index,
      frames: () => frames.current,
      goTo: (i) => latest.current.goTo(i),
    };
    return () => {
      delete window.__hwHarness;
    };
  }, []);

  useFrame(() => {
    frames.current++;
    if (cube.current) cube.current.rotation.y = latest.current.smooth.current * Math.PI * 4;
  });

  return (
    <>
      <color attach="background" args={['#241a6b']} />
      <hemisphereLight args={['#c9d4ff', '#2a1b6e', 1]} />
      <directionalLight position={[4, 8, 6]} intensity={1.4} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[7, 40]} />
        <meshStandardMaterial color="#6fd1a0" roughness={1} />
      </mesh>
      <mesh ref={cube} position={[0, 1.2, 0]}>
        <boxGeometry args={[1.6, 1.6, 1.6]} />
        <meshStandardMaterial color="#ffb35c" roughness={0.6} />
      </mesh>
    </>
  );
}

export default function WorldKitHarness() {
  const chapters = useMemo(
    () => evenChapters([{ id: 'first', label: 'First stop' }, { id: 'second', label: 'Second stop' }, { id: 'third', label: 'Third stop' }]),
    [],
  );
  return (
    <div>
      <WorldStage
        testId="harness-stage"
        label="Development reference scene for the world kit: an orange cube that turns as you scroll."
        chapters={chapters}
        trackSvh={[300, 240]}
        fallback={<SceneFallback emojis={['🧪']} text="The 3D reference scene is resting on this device." from="#241a6b" to="#7c4dff" />}
        scene={(ctx) => <HarnessScene ctx={ctx} />}
        hud={({ index, chapters: cs }) => (
          <div className="absolute left-3 top-3">
            <div className="glass-dark pointer-events-auto px-4 py-2">
              <p className="font-display text-xs font-bold uppercase tracking-widest text-gold">Development harness</p>
              <p className="text-lg font-bold" data-testid="harness-chapter">{cs[index]?.label}</p>
            </div>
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
