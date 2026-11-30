import { useCallback, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { dragDown, dragMove, dragUp, idleDrag, type DragState } from './dragCore';

export interface DragInfo {
  /** Screen pixels from where the press began. */
  dx: number;
  dy: number;
  /** Screen pixels since the previous move. */
  ddx: number;
  ddy: number;
}

interface Options {
  onStart?: () => void;
  onMove?: (d: DragInfo) => void;
  /** Called when the pointer is released or cancelled. `wasClick` is true if it never left the dead zone. */
  onEnd?: (info: { wasClick: boolean; wasDrag: boolean }) => void;
  deadzone?: number;
  disabled?: boolean;
}

/**
 * Drag handlers for a react-three-fiber object. Works with a mouse, a pen and a finger, captures the pointer so the drag keeps
 * going outside the object, ignores second fingers, and does no work when idle. Spread the result onto a mesh or group.
 */
export function useDrag({ onStart, onMove, onEnd, deadzone = 6, disabled }: Options) {
  const state = useRef<DragState>(idleDrag);
  const pointer = useRef<number | null>(null);
  const latest = useRef({ onStart, onMove, onEnd, deadzone, disabled });
  latest.current = { onStart, onMove, onEnd, deadzone, disabled };

  const finish = useCallback((e: ThreeEvent<PointerEvent>) => {
    if (pointer.current === null || e.pointerId !== pointer.current) return;
    try {
      (e.target as unknown as Element).releasePointerCapture?.(e.pointerId);
    } catch {
      /* not captured */
    }
    const r = dragUp(state.current);
    state.current = r.state;
    pointer.current = null;
    latest.current.onEnd?.({ wasClick: r.wasClick, wasDrag: r.wasDrag });
  }, []);

  return {
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      if (latest.current.disabled || pointer.current !== null) return;
      e.stopPropagation();
      pointer.current = e.pointerId;
      try {
        (e.target as unknown as Element).setPointerCapture?.(e.pointerId);
      } catch {
        /* capture is a convenience */
      }
      state.current = dragDown(e.nativeEvent.clientX, e.nativeEvent.clientY);
      latest.current.onStart?.();
    },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      if (pointer.current === null || e.pointerId !== pointer.current) return;
      e.stopPropagation();
      state.current = dragMove(state.current, e.nativeEvent.clientX, e.nativeEvent.clientY, latest.current.deadzone);
      if (state.current.phase === 'dragging') {
        const s = state.current;
        latest.current.onMove?.({ dx: s.dx, dy: s.dy, ddx: s.ddx, ddy: s.ddy });
      }
    },
    onPointerUp: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      finish(e);
    },
    onPointerCancel: (e: ThreeEvent<PointerEvent>) => finish(e),
  };
}
