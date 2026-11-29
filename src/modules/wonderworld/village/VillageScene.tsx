import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { pathX } from '@/lib/terrain';
import { translate } from '@/lib/i18n';
import { useSettings } from '@/store/useSettings';
import { AtmosphereRig } from '@/three/world/AtmosphereRig';
import { Rail } from '@/three/world/rail';
import { SignText } from '@/three/world/SignText';
import { useRailCamera, type CamOverride } from '@/three/world/useRailCamera';
import type { SceneCtx } from '@/three/world/WorldStage';
import { Fireflies } from '@/three/kit/Fireflies';
import { SoftShadows } from '@/three/kit/SoftShadows';
import { makeGlow } from '@/three/kit/glowTexture';
import type { V3 } from '@/three/kit/builders';
import { buildVillage } from './dressing';
import { SkyProps } from './SkyProps';
import { Landmarks } from './Landmarks';
import { Resident } from './Resident';
import { buildLandmarks } from './landmarkSet';
import { GATEWAYS } from './gatewayData';
import { VILLAGE_ATMO } from './villageAtmosphere';
import { SIGNPOST, SQUARE, villageGround, villageRailKeys } from './villageLayout';

interface Props {
  ctx: SceneCtx;
  override: CamOverride | null;
  /** A landmark the pointer or keyboard focus is on. It wins over the chapter. */
  hoverId?: string | null;
}

/** Where fireflies start: along the whole road, low over the ground. */
const spawn = (rand: () => number): V3 => {
  const z = 28 - rand() * 80;
  const x = pathX(z) + (rand() - 0.5) * 20;
  return [x, villageGround(x, z) + 0.5 + rand() * 3.4, z];
};

/**
 * The WonderWorld village: ground, road, cottages, trees, lamps, flowers, pumpkins, the signpost and the sky.
 * The seven landmarks are added by `VillageScene` in later tasks. The camera and sky follow the scroll.
 */
export function VillageScene({ ctx, override, hoverId = null }: Props) {
  const locale = useSettings((s) => s.locale);
  const quality = ctx.quality.quality;
  const set = useMemo(() => buildVillage(quality), [quality]);
  useEffect(() => () => set.dispose(), [set]);
  const landmarks = useMemo(() => buildLandmarks(), []);
  useEffect(() => () => landmarks.dispose(), [landmarks]);
  const blobs = useMemo(() => [...set.blobs, ...landmarks.blobs], [set, landmarks]);
  // one landmark is awake at a time: the one touched or focused, otherwise the one the camera is at
  const awakeId = hoverId ?? (ctx.index >= 1 ? GATEWAYS[ctx.index - 1]?.id ?? null : null);
  const awakeItem = landmarks.items.find((i) => i.id === awakeId) ?? null;
  const glow = useMemo(() => makeGlow(), []);
  useEffect(() => () => glow.dispose(), [glow]);
  const rail = useMemo(() => new Rail(villageRailKeys(ctx.chapters.map((c) => c.at))), [ctx.chapters]);
  useRailCamera(rail, ctx.smooth, { calm: ctx.calm, override });

  const signY = villageGround(SIGNPOST.x, SIGNPOST.z) + 3.0;
  const signAt: V3 = [SIGNPOST.x + Math.sin(SIGNPOST.yaw) * 0.16, signY, SIGNPOST.z + Math.cos(SIGNPOST.yaw) * 0.16];

  return (
    <>
      <AtmosphereRig keys={VILLAGE_ATMO} smooth={ctx.smooth} starCount={Math.round(900 * ctx.quality.particles)} />
      <mesh geometry={set.terrain}>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <mesh geometry={set.solid}>
        <meshStandardMaterial vertexColors roughness={0.85} flatShading side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={set.glow}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <SoftShadows blobs={blobs} glow={glow} ground={villageGround} />
      <Landmarks set={landmarks} awakeId={awakeId} calm={ctx.calm} />
      {awakeItem && <Resident id={awakeItem.id} door={awakeItem.door} />}
      <Fireflies count={Math.max(30, Math.round(160 * ctx.quality.particles))} calm={ctx.calm} glow={glow} spawn={spawn} seed={4242} />
      <SkyProps calm={ctx.calm} />
      <SignText position={signAt} rotation={[0, SIGNPOST.yaw, 0]} fontSize={0.27} maxWidth={3.5} color="#fff7e0" outlineColor="#5a2e12">
        {translate('ww.sign', locale)}
      </SignText>
      {/* the arrival square glows warm */}
      <pointLight position={[SQUARE.x, villageGround(SQUARE.x, SQUARE.z) + 3, SQUARE.z]} color="#ffb070" intensity={26} distance={16} decay={2} />
    </>
  );
}
