import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScrollDirector } from './useScrollDirector';

interface Options {
  /** Position (0..1) of each station along the camera rail. Pass a stable (memoised) array. */
  ats: readonly number[];
  /** Station to start at. */
  initial?: number;
}

/** The nearest valid station for any input: whole numbers only, never outside the list, and 0 when the input is not a number. */
export function stepTarget(i: number, count: number): number {
  if (count <= 0) return 0;
  if (typeof i !== 'number' || !Number.isFinite(i)) return 0;
  return Math.max(0, Math.min(count - 1, Math.round(i)));
}

/**
 * The station-based twin of `useScrollDirector`, for modules that are a set of places instead of a road (HappyHaunts, and later
 * Dreamland, Memory Garden and others). There is no scroll track: `goTo` sets the raw progress straight to that station and the
 * stage's `ProgressSmoother` glides the camera and the atmosphere there, in about 0.7 seconds, or at once with calm motion.
 * It returns the same shape as the scroll director, so scene code does not care which one drives it.
 */
export function useStepDirector({ ats, initial = 0 }: Options): ScrollDirector {
  const start = stepTarget(initial, ats.length);
  const progress = useRef(ats[start] ?? 0);
  const [index, setIndex] = useState(start);

  // If the list of stations changes (a different module state), keep the explorer where they were, within range.
  useEffect(() => {
    setIndex((prev) => {
      const next = stepTarget(prev, ats.length);
      progress.current = ats[next] ?? 0;
      return next;
    });
  }, [ats]);

  const goTo = useCallback(
    (i: number) => {
      const target = stepTarget(i, ats.length);
      progress.current = ats[target] ?? 0;
      setIndex((prev) => (prev === target ? prev : target));
    },
    [ats],
  );

  return { progress, index, goTo };
}
