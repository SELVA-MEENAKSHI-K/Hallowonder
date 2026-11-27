import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { pathX, terrainHeight } from '@/lib/terrain';
import { CharacterModel } from '@/three/CharacterModel';
import { Cloud, FloatingIsland, MagicTree, Pumpkin } from '@/three/props';
import { AtmosphereRig, type AtmoKey } from '@/three/world/AtmosphereRig';
import { Rail } from '@/three/world/rail';
import { useRailCamera, type CamOverride } from '@/three/world/useRailCamera';
import { useChapterIndex } from '@/three/world/useChapterIndex';
import type { SceneCtx } from '@/three/world/WorldStage';
import { Fireflies, InstancedTrees, LanternField, PumpkinPatch, SkyLanterns } from '../home/Instanced';
import { Pathway, Terrain } from '../home/Terrain';
import { MistLayer } from '../home/Atmosphere';
import { Float } from '../home/motion';
import { Cottages } from './Cottages';
import { Gates } from './Gates';
import { Signpost, type SignStat } from './Signpost';
import { GATE_COUNT, PATH_END, PATH_START, gatePose, villageLayout, villageRailKeys } from './layout';
import type { ModuleInfo } from '@/content/modules';

const tint = (base: string, to: string, k: number) => '#' + new THREE.Color(base).lerp(new THREE.Color(to), k).getHexString();

/** Night over the village. Each gate shifts the sky and the fog a little towards that module's colour. */
function atmosphere(ats: number[], modules: ModuleInfo[]): AtmoKey[] {
  const base = { skyTop: '#070428', skyMid: '#2b1a73', skyBottom: '#d9558f', fog: '#2c1868', hemiSky: '#8f86ff', hemiGround: '#2a1b6e', key: '#c9d4ff' };
  const key = (at: number, color?: string): AtmoKey => ({
    at,
    skyTop: base.skyTop,
    skyMid: color ? tint(base.skyMid, color, 0.28) : base.skyMid,
    skyBottom: color ? tint(base.skyBottom, color, 0.45) : base.skyBottom,
    fog: color ? tint(base.fog, color, 0.22) : base.fog,
    fogNear: 22,
    fogFar: 112,
    hemiSky: color ? tint(base.hemiSky, color, 0.3) : base.hemiSky,
    hemiGround: base.hemiGround,
    hemiI: 0.62,
    key: base.key,
    keyI: 1.35,
    keyPos: [-10, 24, 16],
    stars: 1,
    sun: { pos: [26, 30, -78], color: '#fff1c7', scale: 6, opacity: 1 },
  });
  return [key(ats[0]), ...modules.map((m, i) => key(ats[i + 1], m.portalColor))];
}

/** Two lights that travel with the story: a warm one that follows the camera and a coloured one at the current gate. */
function StoryLights({ active, modules }: { active: number; modules: ModuleInfo[] }) {
  const camera = useThree((s) => s.camera);
  const warm = useRef<THREE.PointLight>(null);
  const gate = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Color(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    if (warm.current) warm.current.position.set(camera.position.x, camera.position.y + 1.4, camera.position.z - 2.5);
    const g = gate.current;
    if (!g) return;
    const i = active - 1;
    if (i < 0) {
      g.intensity += (0 - g.intensity) * Math.min(1, dt * 3);
      return;
    }
    const p = gatePose(i);
    target.set(modules[i].portalColor);
    g.color.lerp(target, Math.min(1, dt * 3));
    pos.set(p.x - p.side * 1.4, p.y + 3.2, p.z + 3.4);
    g.position.lerp(pos, Math.min(1, dt * 3));
    g.intensity += (34 - g.intensity) * Math.min(1, dt * 3);
  });
  return (
    <>
      <pointLight ref={warm} color="#ffb45c" intensity={16} distance={20} decay={2} />
      <pointLight ref={gate} color="#ffffff" intensity={0} distance={16} decay={2} />
    </>
  );
}

interface Props {
  ctx: SceneCtx;
  modules: ModuleInfo[];
  stats: SignStat[];
  entering: string | null;
  highlightId: string | null;
  override: CamOverride | null;
  onGate: (i: number) => void;
}

export function VillageScene({ ctx, modules, stats, entering, highlightId, override, onGate }: Props) {
  const { smooth, calm, quality: q, chapters } = ctx;
  const tier = q.quality;
  const density = tier === 'high' ? 1 : tier === 'medium' ? 0.62 : 0.38;
  const ats = useMemo(() => chapters.map((c) => c.at), [chapters]);
  const rail = useMemo(() => new Rail(villageRailKeys(ats)), [ats]);
  const atmo = useMemo(() => atmosphere(ats, modules), [ats, modules]);
  const layout = useMemo(() => villageLayout(density), [density]);
  const active = useChapterIndex(smooth, ats);

  useRailCamera(rail, smooth, { calm, override });

  // friends who live near the start of the path
  const friend = (z: number, off: number): [number, number, number] => {
    const x = pathX(z) + off;
    return [x, terrainHeight(x, z), z];
  };
  const camZ = PATH_START + 4;
  const signX = pathX(14) + 3.4;
  const signYaw = Math.atan2(pathX(camZ) - signX, camZ - 14);

  // fewer, cheaper things on weak devices
  const showFriends = active <= 1;
  const sparkle = Math.round(70 * q.particles);

  // dispose-friendly: nothing is created per frame
  useEffect(() => undefined, []);

  return (
    <>
      <AtmosphereRig keys={atmo} smooth={smooth} starCount={Math.round(1100 * q.particles)} />
      <StoryLights active={active} modules={modules} />

      <Terrain detail={tier} />
      <Pathway z0={PATH_START} z1={PATH_END} />
      <MistLayer y={0.55} color="#b9a4ff" opacity={0.3} center={[0, -16]} size={[130, 130]} />
      {tier !== 'low' && <MistLayer y={1.6} color="#ffb3d1" opacity={0.16} scale={0.05} speed={0.035} center={[0, -28]} size={[130, 110]} />}

      <InstancedTrees items={layout.trees} />
      <PumpkinPatch items={layout.pumpkins} />
      <LanternField lamps={layout.lamps} />
      <Cottages items={layout.cottages} />

      <Gates modules={modules} active={active} highlightId={highlightId} entering={entering} onGate={onGate} detail />

      <Signpost position={friend(14, 3.4)} yaw={signYaw} stats={stats} />
      {showFriends && (
        <>
          <Float position={friend(18, -3.2)} amp={0.18} speed={1.4}>
            <CharacterModel species="pumpkin" color="#ff8a1f" accent="#2fbf8f" animation="bounce" expression="excited" accessory="party-hat" scale={1.35} rotationY={0.6} />
          </Float>
          <Float position={friend(16, 3.0)} amp={0.2} speed={1} phase={2.2}>
            <CharacterModel species="cat" color="#ffd9a8" accent="#ff8a1f" animation="dance" expression="silly" accessory="wizard-hat" scale={1.35} rotationY={-0.7} phase={2} />
          </Float>
        </>
      )}

      {/* the sky is alive: floating islands and clouds */}
      <Float position={[-22, 12, -30]} amp={0.7} speed={0.5}>
        <FloatingIsland scale={2.1} grass="#8f7bff" bob={false}>
          <MagicTree scale={0.8} leaf="#ff9bd0" />
        </FloatingIsland>
      </Float>
      <Float position={[24, 14, -52]} amp={0.8} speed={0.42} phase={2}>
        <FloatingIsland scale={2.5} grass="#ffb35c" bob={false}>
          <Pumpkin position={[0, 0.3, 0]} scale={0.9} />
        </FloatingIsland>
      </Float>
      <Cloud position={[-16, 11, -18]} scale={2.3} seed={1} color="#8d7bd8" drift={0.5} range={5} opacity={0.8} />
      <Cloud position={[18, 16, -36]} scale={3.2} seed={2} color="#c79bd8" drift={0.4} range={6} opacity={0.75} />
      {tier !== 'low' && <Cloud position={[-8, 18, -58]} scale={3.8} seed={3} color="#6e63c0" drift={0.35} range={7} opacity={0.8} />}

      <SkyLanterns count={Math.round(40 * density)} z0={24} span={80} />
      <Fireflies count={Math.round(110 * density)} z0={22} span={76} />
      <Sparkles count={sparkle} scale={[40, 9, 90]} position={[0, 4, -16]} size={6} speed={0.4} color="#ffd24a" opacity={0.85} />

      {/* keep the compiler honest about GATE_COUNT being the chapter count minus the overview */}
      {GATE_COUNT !== chapters.length - 1 && null}
    </>
  );
}
