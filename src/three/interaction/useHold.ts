import { useCallback, useEffect, useRef } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { isHoldKey } from './holdCore';

interface Options {
  /** Called every frame while held, with the seconds since the previous frame. */
  onTick: (dt: number) => void;
  onStart?: () => void;
  onEnd?: () => void;
  /** One press without a hold: a click from a screen reader, a switch device or a quick tap. Called at most once per click. */
  onPress?: () => void;
  enabled?: boolean;
}

/**
 * Press and hold, with every way of pressing: a mouse or a finger on a 3D object (`bind3d`), a mouse or a finger on a button,
 * Space or Enter held on a button, and a plain click for people who cannot hold (`bind`). Runs one animation-frame loop while held and nothing otherwise.
 */
export function useHold({ onTick, onStart, onEnd, onPress, enabled = true }: Options) {
  const holding = useRef(false);
  const raf = useRef(0);
  const last = useRef(0);
  const usedHold = useRef(false);
  const latest = useRef({ onTick, onStart, onEnd, onPress, enabled });
  latest.current = { onTick, onStart, onEnd, onPress, enabled };

  const loop = useCallback((now: number) => {
    if (!holding.current) return;
    const dt = Math.min(0.1, (now - last.current) / 1000);
    last.current = now;
    latest.current.onTick(dt);
    raf.current = requestAnimationFrame(loop);
  }, []);

  const start = useCallback(() => {
    if (!latest.current.enabled || holding.current) return;
    holding.current = true;
    usedHold.current = true;
    last.current = performance.now();
    latest.current.onStart?.();
    raf.current = requestAnimationFrame(loop);
  }, [loop]);

  const stop = useCallback(() => {
    if (!holding.current) return;
    holding.current = false;
    cancelAnimationFrame(raf.current);
    latest.current.onEnd?.();
  }, []);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return {
    start,
    stop,
    isHolding: () => holding.current,
    /** For a DOM button. */
    bind: {
      onPointerDown: (e: ReactPointerEvent) => {
        if (e.button !== undefined && e.button > 0) return;
        start();
      },
      onPointerUp: () => stop(),
      onPointerLeave: () => stop(),
      onPointerCancel: () => stop(),
      onBlur: () => stop(),
      onKeyDown: (e: KeyboardEvent) => {
        if (!isHoldKey(e.key) || e.repeat) return;
        e.preventDefault();
        start();
      },
      onKeyUp: (e: KeyboardEvent) => {
        if (!isHoldKey(e.key)) return;
        e.preventDefault();
        stop();
      },
      /** A click that did not come from a hold (a screen reader, a switch): one warm press. */
      onClick: () => {
        if (usedHold.current) {
          usedHold.current = false;
          return;
        }
        latest.current.onPress?.();
      },
    },
    /** For a react-three-fiber object. */
    bind3d: {
      onPointerDown: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        try {
          (e.target as unknown as Element).setPointerCapture?.(e.pointerId);
        } catch {
          /* optional */
        }
        start();
      },
      onPointerUp: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        stop();
      },
      onPointerCancel: () => stop(),
      onPointerOut: () => stop(),
    },
  };
}
