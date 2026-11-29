import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { clampDt, damp } from './damp';
import type { Rail, V3 } from './rail';

/** A pose the camera leaves the rail for, for example a flight through a doorway. */
export interface CamOverride {
  pos: V3;
  look: V3;
  fov?: number;
  /** How quickly the camera glides to the pose and back (default 2.4 per second). */
  speed?: number;
}

interface Options {
  /** Calm motion: no parallax, no idle drift, and overrides apply instantly. */
  calm: boolean;
  /** While set, the camera glides to this pose. Set it back to null/undefined to return to the rail. */
  override?: CamOverride | null;
  /** Strength of the mouse parallax, 0 to 1 (default 1). */
  parallax?: number;
}

/** Camera movement limits. They are small on purpose: the camera must never feel jumpy. */
export const CAMERA = { parallaxX: 0.9, parallaxY: 0.35, driftX: 0.22, driftY: 0.1, portraitFov: 12, portraitAspect: 0.8 } as const;

/**
 * Puts the react-three-fiber camera on a Rail driven by the smoothed scroll progress.
 * Adds gentle mouse parallax and a slow idle drift (both off with calm motion) and glides to an override pose on request.
 * Allocates nothing per frame.
 */
export function useRailCamera(rail: Rail, smooth: MutableRefObject<number>, options: Options) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const opts = useRef(options);
  opts.current = options;
  const v = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      oPos: new THREE.Vector3(),
      oLook: new THREE.Vector3(),
      oFov: 50,
      ov: 0,
      speed: 2.4,
      px: 0,
      py: 0,
      tx: 0,
      ty: 0,
    }),
    [],
  );

  useEffect(() => {
    const on = (e: PointerEvent) => {
      v.tx = (e.clientX / window.innerWidth) * 2 - 1;
      v.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, [v]);

  useFrame(({ clock, size }, rawDt) => {
    const dt = clampDt(rawDt);
    const { calm, override, parallax = 1 } = opts.current;
    const t = clock.elapsedTime;
    let fov = rail.sample(smooth.current, v.pos, v.look);

    // Mouse parallax and idle drift: both zero with calm motion.
    const m = calm ? 0 : 1;
    v.px = damp(v.px, v.tx, 3, dt);
    v.py = damp(v.py, v.ty, 3, dt);
    const par = m * parallax;
    v.pos.x += v.px * CAMERA.parallaxX * par + Math.sin(t * 0.23) * CAMERA.driftX * m;
    v.pos.y += -v.py * CAMERA.parallaxY * par + Math.sin(t * 0.31) * CAMERA.driftY * m;
    v.look.x += v.px * 0.6 * par;

    // Override pose: glide there, glide back. Instant with calm motion.
    if (override) {
      v.oPos.set(override.pos[0], override.pos[1], override.pos[2]);
      v.oLook.set(override.look[0], override.look[1], override.look[2]);
      v.oFov = override.fov ?? fov;
      v.speed = override.speed ?? 2.4;
    }
    const target = override ? 1 : 0;
    v.ov = calm ? target : damp(v.ov, target, v.speed, dt);
    if (v.ov > 0.0005) {
      const w = v.ov * v.ov * (3 - 2 * v.ov);
      v.pos.lerp(v.oPos, w);
      v.look.lerp(v.oLook, w);
      fov += (v.oFov - fov) * w;
    }

    if (size.width / size.height < CAMERA.portraitAspect) fov += CAMERA.portraitFov; // portrait screens: widen the view so the scene still fits
    camera.position.copy(v.pos);
    camera.lookAt(v.look);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, -1);
}
