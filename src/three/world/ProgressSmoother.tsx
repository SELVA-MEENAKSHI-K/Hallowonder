import { useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { clampDt, damp } from './damp';

/**
 * Damps the raw scroll progress so the camera and the atmosphere glide instead of stepping with the mouse wheel.
 * It runs before everything else (priority -2). Negative priorities never take over react-three-fiber's own rendering.
 * With calm motion the smoothed value follows the scroll position exactly.
 */
export function ProgressSmoother({ raw, smooth, calm }: { raw: MutableRefObject<number>; smooth: MutableRefObject<number>; calm: boolean }) {
  const started = useRef(false);
  useFrame((_, dt) => {
    if (!started.current || calm) {
      smooth.current = raw.current;
      started.current = true;
      return;
    }
    smooth.current = damp(smooth.current, raw.current, 4.5, clampDt(dt));
  }, -2);
  return null;
}
