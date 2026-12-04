import { useCallback, useEffect, useRef } from 'react';
import { useQuality } from '@/three/SceneCanvas';
import { useMotionOK } from '@/store/useSettings';
import type { DockAction } from '@/three/world/ActionDock';
import { FestivalCameraDirector } from './FestivalCameraDirector';
import { FestivalWorld } from './world/World';
import { Fireworks, Notes } from './world/Effects';
import { ArrivalPlaza } from './areas/ArrivalPlaza';
import { DanceParty, type DanceFloorHandle } from './areas/DanceParty';
import { SingingShow } from './areas/SingingShow';
import { MusicGarden } from './areas/MusicGarden';
import { GrandFinale } from './areas/GrandFinale';
import type { AreaId } from './layout';

/**
 * Named `FestivalScene.module.tsx` (not `Festival.tsx` or `FestivalScene.tsx`) deliberately, to avoid any
 * import collision or reviewer confusion with the pre-existing, unrelated `src/three/scenes/FestivalScene.tsx`
 * used by WonderFest — see the HappyHaunts design doc, section 11 (risks).
 *
 * Composes: the camera director, the shared world dressing, all five areas (visibility-toggled like the
 * source, except the Finale which mounts only when active, matching `happyhaunts-source/src/App.jsx`), and
 * the shared fireworks/notes particle systems. Reports a live `DockAction[]` for the active area's
 * pickable objects (A1), via `onActions`.
 */
export interface FestivalSceneProps {
  area: AreaId;
  run: number;
  paused: boolean;
  onActions: (actions: DockAction[]) => void;
}

export function FestivalSceneContent({ area, run, paused, onActions }: FestivalSceneProps) {
  const q = useQuality();
  const motionOk = useMotionOK();
  const low = q.quality === 'low';
  const floorRef = useRef<DanceFloorHandle | null>(null);
  const gardenPlayersRef = useRef<(() => void)[]>([]);

  const onFloorReady = useCallback((h: DanceFloorHandle) => {
    floorRef.current = h;
    const actions: DockAction[] = Array.from({ length: 121 }, (_, i) => ({
      id: `tile-${i}`,
      group: 'Dance floor',
      label: `Light tile ${i + 1}`,
      onPress: () => floorRef.current?.tapTile(i),
    }));
    onActions(actions);
  }, [onActions]);

  const onGardenPlayersReady = useCallback((players: (() => void)[]) => {
    gardenPlayersRef.current = players;
    const actions: DockAction[] = players.map((_, i) => ({
      id: `instrument-${i}`,
      group: 'Music Garden',
      label: `Play instrument ${i + 1}`,
      onPress: () => gardenPlayersRef.current[i]?.(),
    }));
    onActions(actions);
  }, [onActions]);

  // Festival/Singing/Finale areas expose "twirl" through each FestivalCreature's own click handler; a full
  // per-performer twin list isn't practical for an 8-26 member crowd. `useResetActionsForArea` (called by
  // the parent route component, outside the Canvas) clears the dock to empty for these areas so stale
  // Dance-floor/Garden twins from a previous area never linger.

  return (
    <>
      <FestivalCameraDirector reduced={!motionOk} paused={paused} />
      <FestivalWorld low={low} />
      <ArrivalPlaza active={area === 'festival'} />
      <DanceParty active={area === 'dance'} low={low} onFloorReady={area === 'dance' ? onFloorReady : undefined} />
      <SingingShow active={area === 'singing'} />
      <MusicGarden active={area === 'garden'} registerPlayers={area === 'garden' ? onGardenPlayersReady : undefined} />
      {area === 'finale' && <GrandFinale key={run} />}
      <Fireworks />
      <Notes />
    </>
  );
}

/** Clears the dock's action list for areas with no per-object twins (festival/singing/finale), once per area change. */
export function useResetActionsForArea(area: AreaId, onActions: (actions: DockAction[]) => void): void {
  useEffect(() => {
    if (area !== 'dance' && area !== 'garden') onActions([]);
  }, [area, onActions]);
}
