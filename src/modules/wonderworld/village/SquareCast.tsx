import { useMemo } from 'react';
import type { Quality } from '@/lib/device';
import { CastActor } from '@/three/cast/CastActor';
import { useCast } from '@/three/cast/useCast';
import type { WalkPlan } from '@/three/cast/walker';
import { SQUARE, villageGround } from './villageLayout';

/** How many of the explorer's friends stroll the square, by device tier (each costs about 20 draw calls). Medium is 1, not the 2 first proposed, because 2 measured 92 calls on a phone against a budget of 90. */
export const CAST_LIMIT: Record<Quality, number> = { high: 4, medium: 1, low: 1 };

/**
 * The explorer's own friends and family members (or the starter friends, if none are saved yet) strolling around the arrival square,
 * stopping now and then to wave. Uses the foundation cast kit unchanged.
 */
export function SquareCast({ limit }: { limit: number }) {
  const cast = useCast({ limit });
  const y = villageGround(SQUARE.x, SQUARE.z);
  const plans = useMemo<WalkPlan[]>(
    () =>
      Array.from({ length: 4 }, (_, i) => {
        const r = 1.7 + i * 0.65;
        const pts = Array.from({ length: 6 }, (_, k) => {
          const a = ((i % 2 ? -1 : 1) * k * Math.PI * 2) / 6 + i * 0.9;
          return [SQUARE.x + Math.cos(a) * r, 0, SQUARE.z + Math.sin(a) * r] as [number, number, number];
        });
        return { points: pts, loop: true, pauseSec: 1.4, wave: true };
      }),
    [],
  );
  return (
    <group position={[0, y, 0]}>
      {cast.map((m, i) => (
        <CastActor key={m.id} member={m} plan={plans[i % plans.length]} offsetSec={i * 2.4} animated scale={0.95} />
      ))}
    </group>
  );
}
