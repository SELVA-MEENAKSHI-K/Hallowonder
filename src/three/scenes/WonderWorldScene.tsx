import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import type { MotionValue } from 'framer-motion';
import { SkyDome } from '../Sky';
import { AmbientDrift } from '../common';
import { Cloud, FantasyHouse, FloatingIsland, Lantern, MagicTree, Portal, Pumpkin } from '../props';
import { CharacterModel } from '../CharacterModel';
import { useQuality } from '../SceneCanvas';
import { PORTAL, pathX, terrainHeight } from '@/lib/terrain';
import { buildLayout } from './home/layout';
import { Terrain, Pathway } from './home/Terrain';
import { FlickerLight, MistLayer, NightMoon, PortalBeam, StandingStones, pathLightPositions } from './home/Atmosphere';
import { Fireflies, InstancedTrees, LanternField, PumpkinPatch, SkyLanterns } from './home/Instanced';
import { Float, Orbit } from './home/motion';
import { CameraRig } from './home/CameraRig';
import { HomeEffects } from './home/Effects';

interface Props {
  diving: boolean;
  onEnter: () => void;
  onDiveDone: () => void;
  /** 0 → 1 scroll progress through the hero (framer-motion value, read every frame, never re-renders React). */
  progress: MotionValue<number>;
  skipIntro: boolean;
  /** false on low-quality devices: the composer is skipped and the renderer's own tone mapping is used. */
  post: boolean;
}

/** Marks every solid mesh below as a shadow caster/receiver (transparent glows are skipped), without editing shared props. */
function ShadowCasters({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const g = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    if (!enabled) return;
    g.current?.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      o.castShadow = mats.every((m: THREE.Material) => !m.transparent && m.depthWrite !== false);
      o.receiveShadow = true;
    });
  }, [enabled]);
  return <group ref={g}>{children}</group>;
}

/**
 * QA only (localStorage "hw.e2e" = "1"): exposes per-frame draw calls so tests can verify the scene really renders.
 * It is only mounted when the composer is active, because a positive-priority frame subscriber would otherwise
 * take over (and stop) react-three-fiber's automatic rendering.
 */
function ProbeLoop() {
  const { gl } = useThree();
  const last = useRef({ calls: 0, triangles: 0, frames: 0 });
  useEffect(() => {
    gl.info.autoReset = false;
    Object.assign(window, { __hwHome: { info: () => ({ ...last.current }) } });
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);
  useFrame(() => {
    last.current = { calls: gl.info.render.calls, triangles: gl.info.render.triangles, frames: last.current.frames + 1 };
    gl.info.reset();
  }, 3);
  return null;
}
function TestProbe({ enabled }: { enabled: boolean }) {
  const on = enabled && typeof localStorage !== 'undefined' && localStorage.getItem('hw.e2e') === '1';
  return on ? <ProbeLoop /> : null;
}

export function WonderWorldScene({ diving, onEnter, onDiveDone, progress, skipIntro, post }: Props) {
  const q = useQuality();
  const tier = q.quality;
  const density = tier === 'high' ? 1 : tier === 'medium' ? 0.62 : 0.38;
  const shadows = tier !== 'low';
  const [hover, setHover] = useState(false);
  // Adaptive "lite" mode: if the frame rate stays under 30 fps after start-up, drop Depth of Field + MSAA and shrink shadows.
  const [lite, setLite] = useState(false);
  const clock = useThree((s) => s.clock);
  const fxTier = lite && tier === 'high' ? 'medium' : tier;
  const shadowMap = fxTier === 'high' ? 1536 : 1024;
  const layout = useMemo(() => buildLayout(density), [density]);
  const lights = useMemo(() => pathLightPositions().slice(0, tier === 'high' ? 4 : tier === 'medium' ? 2 : 1), [tier]);
  const g = (x: number, z: number) => terrainHeight(x, z);

  // heroes stand right beside the path so they are always the centre of attention
  const heroes = useMemo(
    () => [
      { id: 'ghost', z: 1, side: -1, off: 4.4 },
      { id: 'pumpkin', z: 2, side: 1, off: 3.6 },
      { id: 'cat', z: -5, side: -1, off: 4.4 },
      { id: 'cloud', z: -3, side: 1, off: 3.2 },
    ].map((h) => ({ ...h, x: pathX(h.z) + h.side * h.off })),
    [],
  );
  const heroPos = (id: string): [number, number, number] => {
    const h = heroes.find((x) => x.id === id)!;
    return [h.x, g(h.x, h.z), h.z];
  };

  return (
    <>
      <color attach="background" args={['#0a0630']} />
      <fog attach="fog" args={['#2c1868', 24, 112]} />
      <SkyDome top="#070428" mid="#2b1a73" bottom="#d9558f" />
      <Stars radius={80} depth={25} count={Math.round(3600 * q.particles)} factor={5} saturation={0.5} fade speed={0.7} />
      <NightMoon />

      {/* ---------- lighting: cool moonlight, warm lanterns, soft shadows ---------- */}
      <AmbientDrift colorA="#8f86ff" colorB="#ffb0d6" base={0.55} range={0.12} speed={0.07} />
      <directionalLight
        castShadow={shadows}
        position={[-10, 24, 16]}
        intensity={1.5}
        color="#c9d4ff"
        shadow-mapSize={[shadowMap, shadowMap]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={26}
        shadow-camera-bottom={-36}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      />
      <directionalLight position={[14, 9, -30]} intensity={0.75} color="#ff9bd0" />
      {lights.map((p, i) => (
        <FlickerLight key={i} position={p} phase={i * 1.7} intensity={tier === 'low' ? 10 : 15} />
      ))}
      <pointLight position={[PORTAL.x, PORTAL.y, PORTAL.z + 3]} color="#9d7bff" intensity={tier === 'low' ? 30 : 55} distance={26} decay={2} />

      <CameraRig progress={progress} diving={diving} onDiveDone={onDiveDone} skipIntro={skipIntro} />

      {/* ---------- ground: rolling hills + glowing path + mist ---------- */}
      <Terrain detail={tier} />
      <Pathway />
      <MistLayer y={0.55} color="#b9a4ff" opacity={0.34} />
      {tier !== 'low' && <MistLayer y={1.5} color="#ffb3d1" opacity={0.2} scale={0.05} speed={0.035} center={[0, -16]} size={[100, 80]} />}
      {tier === 'high' && <MistLayer y={2.7} color="#8fe3c0" opacity={0.12} scale={0.045} speed={0.03} center={[0, -30]} size={[120, 70]} />}

      {/* ---------- the village (foreground → middle ground → background) ---------- */}
      <ShadowCasters enabled={shadows}>
        <InstancedTrees items={layout.trees} />
        <PumpkinPatch items={layout.pumpkins} />
        <LanternField lamps={layout.lamps} />

        {layout.houses.map((h, i) => (
          <FantasyHouse key={i} position={[h.x, g(h.x, h.z), h.z]} wall={h.wall} roof={h.roof} style={h.style} rotationY={h.yaw} scale={h.scale} />
        ))}

        {/* friendly heroes: big, close to the path and clearly animated */}
        <Float position={heroPos('ghost')} amp={0.32} speed={1.1}>
          <CharacterModel species="ghost" color="#ffffff" accent="#7c4dff" animation="wave" expression="happy" costume="scarf" accessory="lantern" scale={1.75} rotationY={0.7} />
        </Float>
        <Float position={heroPos('pumpkin')} amp={0.18} speed={1.4} phase={1.3}>
          <CharacterModel species="pumpkin" color="#ff8a1f" accent="#2fbf8f" animation="bounce" expression="excited" accessory="party-hat" scale={1.65} rotationY={-0.7} phase={1} />
        </Float>
        <Float position={heroPos('cat')} amp={0.22} speed={1} phase={2.4}>
          <CharacterModel species="cat" color="#ffd9a8" accent="#ff8a1f" animation="dance" expression="silly" accessory="wizard-hat" scale={1.7} rotationY={0.8} phase={2} />
        </Float>
        <Float position={[heroPos('cloud')[0], heroPos('cloud')[1] + 3.2, heroPos('cloud')[2]]} amp={0.7} speed={0.8} phase={3.1}>
          <CharacterModel species="cloud" color="#ffffff" accent="#ff9bd8" animation="float" expression="calm" scale={1.6} rotationY={-0.5} phase={3} />
        </Float>

        {/* wanderers flying loops through the village */}
        <Orbit center={[pathX(-3), -3]} rx={9} rz={4.5} y={6.2} bob={0.9} speed={0.2}>
          <CharacterModel species="ghost" color="#e9ecff" accent="#ff7bb8" animation="dance" expression="excited" accessory="flower-crown" scale={1.5} />
        </Orbit>
        {tier !== 'low' && (
          <Orbit center={[pathX(-9), -9]} rx={11} rz={5} y={8.5} bob={1.1} speed={0.16} phase={2.4}>
            <CharacterModel species="bat" color="#b9a4ff" accent="#ff7bb8" animation="float" expression="happy" scale={1.4} />
          </Orbit>
        )}
        {tier === 'high' && (
          <Orbit center={[pathX(2), 2]} rx={7} rz={3.4} y={4.4} bob={0.7} speed={0.26} phase={4.6}>
            <CharacterModel species="dragon" color="#8fe3c0" accent="#ffd24a" animation="bounce" expression="excited" accessory="crown" scale={1.15} />
          </Orbit>
        )}

        {/* the portal at the end of the path */}
        <StandingStones />
        <Portal position={[PORTAL.x, PORTAL.y, PORTAL.z]} scale={3.1} hovered={hover || diving} onClick={onEnter} onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)} />
      </ShadowCasters>
      <PortalBeam />

      {/* ---------- sky life: floating islands, clouds, lanterns, particles ---------- */}
      <Float position={[-19, 11, -34]} amp={0.7} speed={0.5}>
        <FloatingIsland scale={2.1} grass="#8f7bff" bob={false}>
          <MagicTree scale={0.8} leaf="#ff9bd0" />
          <Lantern position={[0.8, 0.4, 0.4]} scale={1.2} />
        </FloatingIsland>
      </Float>
      <Float position={[21, 13.5, -40]} amp={0.8} speed={0.42} phase={2}>
        <FloatingIsland scale={2.5} grass="#ffb35c" bob={false}>
          <FantasyHouse scale={0.8} wall="#ff9bd8" roof="#7c4dff" style="tower" />
          <Pumpkin position={[-0.9, 0.3, 0.5]} scale={0.5} />
        </FloatingIsland>
      </Float>
      {tier !== 'low' && (
        <Float position={[3, 18, -54]} amp={0.9} speed={0.35} phase={4}>
          <FloatingIsland scale={3.2} grass="#7be0c0" bob={false}>
            <Pumpkin position={[0, 0.3, 0]} scale={0.9} />
            <MagicTree position={[-1, 0, 0.5]} scale={0.9} leaf="#b9a4ff" />
          </FloatingIsland>
        </Float>
      )}
      <Cloud position={[-14, 10, -14]} scale={2.3} seed={1} color="#8d7bd8" drift={0.5} range={5} opacity={0.8} />
      <Cloud position={[16, 15, -30]} scale={3.2} seed={2} color="#c79bd8" drift={0.4} range={6} opacity={0.75} />
      <Cloud position={[-6, 19, -46]} scale={3.8} seed={3} color="#6e63c0" drift={0.35} range={7} opacity={0.8} />
      {tier !== 'low' && <Cloud position={[28, 9, -20]} scale={2.6} seed={4} color="#a98cf0" drift={0.45} range={5} opacity={0.7} />}

      <SkyLanterns count={Math.round(36 * density)} />
      <Fireflies count={Math.round(80 * density)} />
      <Sparkles count={Math.round(120 * q.particles)} scale={[34, 9, 40]} position={[0, 4, -6]} size={6} speed={0.5} color="#ffd24a" opacity={0.9} />
      <Sparkles count={Math.round(70 * q.particles)} scale={[28, 7, 30]} position={[0, 3, -4]} size={5} speed={0.35} color="#ffb3d1" opacity={0.8} />
      <Sparkles count={Math.round(90 * q.particles)} scale={[8, 8, 3]} position={[PORTAL.x, PORTAL.y, PORTAL.z + 0.5]} size={7} speed={1.3} color="#d9ccff" noise={2} />

      <PerformanceMonitor ms={300} iterations={8} bounds={() => [30, 60]} onDecline={() => { if (clock.elapsedTime > 9) setLite(true); }} />
      <TestProbe enabled={post} />
      {post && <HomeEffects quality={fxTier} progress={progress} />}
    </>
  );
}
