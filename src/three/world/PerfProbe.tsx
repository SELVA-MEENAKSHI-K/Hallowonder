import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

/** What the probe publishes on `window.__hwPerf`. Numbers come from the renderer, not from estimates. */
export interface PerfSnapshot {
  /** Frames per second over the last second. */
  fps: number;
  /** Draw calls and triangles of the last whole frame (all passes, including post-processing). */
  calls: number;
  triangles: number;
  /** Highest values seen since the last reset. */
  maxCalls: number;
  maxTriangles: number;
  /** Live GPU resources. A leak shows as these growing across mounts. */
  geometries: number;
  textures: number;
  /** Frames drawn since mount. Stays still while the stage is paused. */
  frames: number;
  reset: () => void;
}

declare global {
  interface Window {
    __hwPerf?: PerfSnapshot;
  }
}

function enabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('debug') === '1' || window.localStorage.getItem('hw.e2e') === '1';
  } catch {
    return false;
  }
}

/**
 * Measures the real renderer cost. Silent unless `?debug=1` or `localStorage hw.e2e=1`.
 * It never draws and never takes over rendering (negative priority only).
 * Counters are reset at the start of each frame, so every read is one whole frame across all passes.
 */
export function PerfProbe() {
  const on = enabled();
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    if (!on) return;
    const prevAuto = gl.info.autoReset;
    gl.info.autoReset = false;
    const snap: PerfSnapshot = {
      fps: 0,
      calls: 0,
      triangles: 0,
      maxCalls: 0,
      maxTriangles: 0,
      geometries: 0,
      textures: 0,
      frames: 0,
      reset: () => {
        snap.maxCalls = 0;
        snap.maxTriangles = 0;
      },
    };
    window.__hwPerf = snap;
    return () => {
      gl.info.autoReset = prevAuto;
      if (window.__hwPerf === snap) delete window.__hwPerf;
    };
  }, [gl, on]);

  useFrame((_, dt) => {
    const snap = window.__hwPerf;
    if (!on || !snap) return;
    const info = gl.info;
    // Read what the previous frame cost, then clear for this one.
    if (snap.frames > 0) {
      snap.calls = info.render.calls;
      snap.triangles = info.render.triangles;
      snap.maxCalls = Math.max(snap.maxCalls, snap.calls);
      snap.maxTriangles = Math.max(snap.maxTriangles, snap.triangles);
    }
    snap.geometries = info.memory.geometries;
    snap.textures = info.memory.textures;
    info.reset();
    snap.frames += 1;
    if (dt > 0) snap.fps = snap.fps === 0 ? 1 / dt : snap.fps * 0.9 + (1 / dt) * 0.1;
  }, -1000);

  return null;
}
