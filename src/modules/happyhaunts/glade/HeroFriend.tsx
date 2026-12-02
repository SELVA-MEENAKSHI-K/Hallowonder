import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CharacterModel, type RoutineProp } from '@/three/CharacterModel';
import type { CharacterDraft } from '../data';
import { makeWalker, stepWalker, type WalkPlan } from '@/three/cast/walker';
import { heroWaypoints, stationPose } from './gladeLayout';
import type { StationId } from './gladeLayout';
import { stationIndex } from './journey';

interface Props {
  draft: CharacterDraft;
  station: StationId;
  calm: boolean;
  routine?: RoutineProp;
  pulse?: number;
  hopKey?: number;
  /** True while the friend should stand still and face the camera (most stations); false while walking between them. */
  posed: boolean;
  /** Rendered inside the same positioned, facing group as the friend itself (for example Moonclay Pond's drag zones),
   * so a sculpting handle is always exactly where the visible character is, however it is walking or posed. */
  children?: import('react').ReactNode;
}

/** Under 1.2s to cross one 9-unit gap, well inside the plan's budget. */
const WALK_SPEED = 9;

/**
 * The friend being made: it stands at the active station, faces the visitor, and walks to the next station when the
 * explorer moves on, in well under 1.2 seconds. The same `CharacterModel` every other module uses, with the optional
 * `shape` and `routine` props this module adds.
 */
export function HeroFriend({ draft, station, calm, routine, pulse, hopKey, posed, children }: Props) {
  const group = useRef<THREE.Group>(null);
  const plan = useMemo<WalkPlan>(() => ({ points: heroWaypoints(), loop: false, pauseSec: 0, wave: false }), []);
  const walker = useRef(makeWalker(plan));
  const targetIndex = useRef(stationIndex(station));
  useEffect(() => {
    targetIndex.current = stationIndex(station);
  }, [station]);

  useFrame((_, dt) => {
    const w = walker.current;
    const atTarget = w.at === targetIndex.current && w.phase === 'pause';
    if (!atTarget) {
      // walk toward the current target, one waypoint at a time (the plan is a straight sequence, never looping back)
      const dir = targetIndex.current > w.at ? 1 : -1;
      w.target = Math.max(0, Math.min(plan.points.length - 1, w.at + dir));
      w.phase = 'walk';
      stepWalker(w, plan, calm ? 999 : Math.min(0.1, dt), WALK_SPEED);
    }
    const g = group.current;
    if (!g) return;
    g.position.set(w.x, w.y, w.z);
    const facing = posed && atTarget ? stationPose(targetIndex.current).signYaw : w.heading;
    g.rotation.y = facing;
  });

  return (
    <group ref={group}>
      <CharacterModel
        species={draft.species}
        color={draft.color}
        accent={draft.accent}
        expression={draft.expression}
        animation={draft.animation}
        costume={draft.costume}
        accessory={draft.accessory}
        shape={draft.shape}
        routine={routine}
        pulse={pulse}
        hopKey={hopKey}
        scale={1.15}
      />
      {children}
    </group>
  );
}
