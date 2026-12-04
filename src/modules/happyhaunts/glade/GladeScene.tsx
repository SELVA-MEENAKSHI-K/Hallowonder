import { useEffect, useMemo } from 'react';
import { AtmosphereRig } from '@/three/world/AtmosphereRig';
import { Rail } from '@/three/world/rail';
import { useRailCamera } from '@/three/world/useRailCamera';
import type { SceneCtx } from '@/three/world/WorldStage';
import { Fireflies } from '@/three/kit/Fireflies';
import { SoftShadows } from '@/three/kit/SoftShadows';
import { makeGlow } from '@/three/kit/glowTexture';
import type { HauntCharacter, MoveId, Tempo } from '@/types';
import type { CharacterDraft } from '../data';
import type { RoutineProp } from '@/three/CharacterModel';
import { buildGlade, gladeFireflySpawn } from './gladeBuilders';
import { gladeGround, gladeRailKeys, heroStandAt } from './gladeLayout';
import { GLADE_ATMO } from './gladeAtmosphere';
import { HeroFriend } from './HeroFriend';
import { EggNest } from './stations/EggNest';
import { MoonclayDragZones, MoonclayPond } from './stations/MoonclayPond';
import { CostumeTree } from './stations/CostumeTree';
import { DanceFloor } from './stations/DanceFloor';
import { FriendshipMeadow } from './stations/FriendshipMeadow';
import type { StationId } from './gladeLayout';
import { stationIndex } from './journey';
import { type ShapeKey } from '../sculpt/shape';

export interface GladeApi {
  onHatched: (draft: CharacterDraft) => void;
  onDragPart: (key: ShapeKey, delta: number) => void;
  onPaint: (id: string) => void;
  onToggleCostume: (id: string) => void;
  onToggleAccessory: (id: string) => void;
  onExpression: (id: CharacterDraft['expression']) => void;
  onTeach: (id: MoveId) => void;
  onSelectLantern: (i: number | null) => void;
  onRemoveMove: (i: number) => void;
  onTempo: (t: Tempo) => void;
  onShowMe: () => void;
  onMeadowPick: (id: string) => void;
}

interface Props {
  ctx: SceneCtx;
  station: StationId;
  hatched: boolean;
  draft: CharacterDraft;
  autoChoice: string | null;
  meadowVisible: HauntCharacter[];
  selectedLantern: number | null;
  playing: boolean;
  activeBeat: number;
  pulse: number;
  hopKey: number;
  api: GladeApi;
  onAnnounce: (text: string) => void;
  registerActions: (stationActions: { id: string; label: string; onPress: () => void }[]) => void;
}

/** The whole Hatching Hollow glade: ground and shared dressing, five stations, the hero friend, the sky. Only the
 * active station's heavy content is mounted, so the budget stays close to one station's worth plus the glade shell. */
export function GladeScene({ ctx, station, hatched, draft, autoChoice, meadowVisible, selectedLantern, playing, activeBeat, pulse, hopKey, api, onAnnounce, registerActions }: Props) {
  const quality = ctx.quality.quality;
  const set = useMemo(() => buildGlade(quality), [quality]);
  useEffect(() => () => set.dispose(), [set]);
  const glow = useMemo(() => makeGlow(), []);
  useEffect(() => () => glow.dispose(), [glow]);
  const rail = useMemo(() => new Rail(gladeRailKeys(ctx.chapters.map((c) => c.at))), [ctx.chapters]);
  useRailCamera(rail, ctx.smooth, { calm: ctx.calm });

  const routine: RoutineProp | undefined = draft.dance && draft.dance.moves.length > 0 ? { moves: draft.dance.moves, tempo: draft.dance.tempo, runId: playing ? 1 : 0, onBeat: () => undefined, onDone: () => undefined } : undefined;
  const activeStand = useMemo(() => heroStandAt(stationIndex(station)), [station]);

  return (
    <>
      <AtmosphereRig keys={GLADE_ATMO} smooth={ctx.smooth} starCount={Math.round(700 * ctx.quality.particles)} />
      <mesh geometry={set.terrain}>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <mesh geometry={set.solid}>
        <meshStandardMaterial vertexColors roughness={0.85} flatShading />
      </mesh>
      <mesh geometry={set.glow}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <SoftShadows blobs={set.blobs} glow={glow} ground={gladeGround} />
      <Fireflies count={Math.max(30, Math.round(160 * ctx.quality.particles))} calm={ctx.calm} glow={glow} spawn={gladeFireflySpawn} seed={5252} />
      {/* a warm pool of light over whichever station the explorer is at, so it always feels like the lit, inhabited heart of the glade */}
      <pointLight position={[activeStand.x, activeStand.y + 2.6, activeStand.z]} color="#ffcf8a" intensity={22} distance={10} decay={2} />

      {station === 'nest' && (
        <EggNest calm={ctx.calm} onHatched={api.onHatched} autoChoice={autoChoice} onAnnounce={onAnnounce} registerActions={registerActions} />
      )}
      {station === 'pond' && hatched && (
        <MoonclayPond draft={draft} onPaint={api.onPaint} registerActions={registerActions} />
      )}
      {station === 'tree' && hatched && (
        <CostumeTree draft={draft} onToggleCostume={api.onToggleCostume} onToggleAccessory={api.onToggleAccessory} onExpression={api.onExpression} registerActions={registerActions} />
      )}
      {station === 'floor' && hatched && (
        <DanceFloor
          moves={draft.dance?.moves ?? []}
          tempo={draft.dance?.tempo ?? 'medium'}
          selected={selectedLantern}
          playing={playing}
          activeBeat={activeBeat}
          onTeach={api.onTeach}
          onSelectLantern={api.onSelectLantern}
          onRemove={api.onRemoveMove}
          onTempo={api.onTempo}
          onShowMe={api.onShowMe}
          registerActions={registerActions}
        />
      )}
      {station === 'meadow' && hatched && <FriendshipMeadow visible={meadowVisible} calm={ctx.calm} onPick={api.onMeadowPick} />}

      {hatched && (
        <HeroFriend draft={draft} station={station} calm={ctx.calm} routine={routine} pulse={pulse} hopKey={hopKey} posed={station !== 'meadow'}>
          {station === 'pond' && <MoonclayDragZones species={draft.species} onDragPart={api.onDragPart} />}
        </HeroFriend>
      )}
    </>
  );
}
