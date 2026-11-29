import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CharacterModel } from '@/three/CharacterModel';
import { useSettings } from '@/store/useSettings';
import { clampDt, damp } from '@/three/world/damp';
import { SPECIES_SPEED, type CastMember } from './cast';
import { makeWalker, stepWalker, type WalkPlan, type WalkerState } from './walker';

/** Calm motion slows walking to this fraction. Walking is content, so it stays alive, but gentler. */
const CALM_WALK = 0.4;

interface Props {
  member: CastMember;
  /** The route. Waypoints are in the parent's space. Read every frame, so a module may change it. */
  plan: WalkPlan;
  /** Seconds to run the route ahead of the start, so actors sharing a route are staggered. */
  offsetSec?: number;
  /** false: draw still and do not walk. Use it for actors beyond the tier cap (see `animatedLimit`). */
  animated?: boolean;
  /** Beyond this distance from the camera the actor keeps walking but is drawn still (default 28). */
  stillBeyond?: number;
  scale?: number;
  /** Called when the actor is touched. Any touchable actor also needs a matching Action Dock entry. */
  onPick?: (member: CastMember) => void;
}

const walkAnimation = (a: CastMember['animation']): CastMember['animation'] => (a === 'dance' || a === 'wave' ? 'float' : a);

/**
 * A character that walks a route, turns to face where it is going, leans and bobs a little while walking,
 * and waves while it stands at a waypoint. It wraps the unchanged CharacterModel, so every look and costume works.
 * Allocates nothing per frame; React state changes only when the actor starts or stops waving, or goes far or near.
 */
export function CastActor({ member, plan, offsetSec = 0, animated = true, stillBeyond = 28, scale = 1, onPick }: Props) {
  const root = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const walker = useRef<WalkerState | null>(null);
  const planRef = useRef(plan);
  planRef.current = plan;
  if (!walker.current) walker.current = makeWalker(plan, offsetSec, SPECIES_SPEED[member.species]);
  const start = useRef<[number, number, number]>([walker.current.x, walker.current.y, walker.current.z]);
  const gait = useRef(0);
  const farRef = useRef(false);
  const wavingRef = useRef(false);
  const [far, setFar] = useState(false);
  const [waving, setWaving] = useState(false);
  const still = !animated || far;

  useEffect(() => {
    if (root.current) root.current.userData.still = still;
  }, [still]);
  useEffect(() => {
    if (root.current) root.current.userData.waving = waving;
  }, [waving]);

  useFrame(({ camera, clock }, rawDt) => {
    const g = root.current;
    const inn = inner.current;
    const w = walker.current;
    if (!g || !inn || !w) return;
    const dt = clampDt(rawDt);
    const k = useSettings.getState().calmMotion ? CALM_WALK : 1;
    if (animated) stepWalker(w, planRef.current, dt, SPECIES_SPEED[member.species] * k);
    g.position.set(w.x, w.y, w.z);
    g.rotation.y = w.heading;

    const dx = camera.position.x - w.x;
    const dy = camera.position.y - w.y;
    const dz = camera.position.z - w.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const isFar = farRef.current ? dist > stillBeyond * 0.85 : dist > stillBeyond; // hysteresis: no flicker at the boundary
    if (isFar !== farRef.current) {
      farRef.current = isFar;
      setFar(isFar);
    }
    const isWaving = animated && w.phase === 'pause' && !!planRef.current.wave;
    if (isWaving !== wavingRef.current) {
      wavingRef.current = isWaving;
      setWaving(isWaving);
    }

    const walking = animated && !isFar && w.phase === 'walk';
    gait.current = damp(gait.current, walking ? 1 : 0, 8, dt);
    inn.position.y = Math.abs(Math.sin(clock.elapsedTime * 5.2 + start.current[0])) * 0.07 * gait.current * k;
    inn.rotation.x = 0.09 * gait.current * k; // a positive turn about x tips the head towards +z, the way the character faces
  });

  return (
    <group ref={root} name={`actor:${member.id}`} position={start.current} userData={{ actor: true, id: member.id, still, waving }}>
      <group ref={inner}>
        <CharacterModel
          species={member.species}
          color={member.color}
          accent={member.accent}
          costume={member.costume}
          accessory={member.accessory}
          expression={member.expression}
          animation={waving ? 'wave' : walkAnimation(member.animation)}
          scale={scale}
          still={still}
          onClick={onPick ? () => onPick(member) : undefined}
        />
      </group>
    </group>
  );
}
