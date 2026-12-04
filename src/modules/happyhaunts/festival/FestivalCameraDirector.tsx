import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { festivalAudio } from '@/services/audio/festivalEngine';
import { useFestivalStore } from './store';
import { LAYOUT, type AreaId } from './layout';

/**
 * Scripted multi-shot cinematic camera, ported from `happyhaunts-source/src/CameraDirector.jsx` (see the
 * HappyHaunts design doc, section 3). Takes direct control of `useThree().camera` via `useFrame` — this is
 * deliberately NOT built as a `WorldStage` driver, because it does scripted per-area shot cycling plus live
 * pointer-drag-orbit and pinch-zoom simultaneously, independent of any scroll/step progress value.
 *
 * `reduced` should come from `useMotionOK()` at the call site (not a local `matchMedia` check, unlike the
 * source). `paused` should mirror `SceneCanvas`'s pause-when-hidden so no camera animation runs or
 * accumulates time while the canvas is off-screen.
 */

type Shot = [[number, number, number], [number, number, number]];

const SHOTS: Partial<Record<AreaId, Shot[]>> = {
  festival: [
    [[0, 8.5, 29], [0, 5, -1]],
    [[-11, 4, 18], [0, 4, 0]],
    [[3, 3.4, 12.5], [0, 3.4, 1]],
    [[14, 9, 20], [-1, 4, 0]],
    [[0, 15, 30], [0, 9, -6]],
  ],
  dance: [
    [[0, 11, 24], [0, 1.8, 0]],
    [[-5.5, 5, 17], [0, 2, 0]],
    [[3, 3.2, 12], [0, 2, 0]],
    [[0.1, 25, 10], [0, 0, 0]],
    [[6.5, 7, 18], [0, 2.4, 0]],
  ],
  singing: [
    [[0, 6, 22], [0, 4, 0]],
    [[-4, 3.4, 10.5], [-1, 3, 1]],
    [[5.5, 3.8, 11], [1.5, 2.9, 0]],
    [[0, 3.2, 9.6], [0, 2.9, 1]],
    [[11, 8, 19], [0, 3.8, -1]],
  ],
  garden: [
    [[0, 9.5, 21.5], [0, 1.4, 0]],
    [[-5, 7.5, 19.5], [0, 1.5, 0]],
    [[5, 8, 19.5], [0, 1.5, 0]],
  ],
};

function worldShot(area: Exclude<AreaId, 'finale'>, [p, t]: Shot): [THREE.Vector3, THREE.Vector3] {
  const a = LAYOUT[area];
  const up = new THREE.Vector3(0, 1, 0);
  const wp = new THREE.Vector3(...p).applyAxisAngle(up, a.rot).add(new THREE.Vector3(...a.pos));
  const wt = new THREE.Vector3(...t).applyAxisAngle(up, a.rot).add(new THREE.Vector3(...a.pos));
  return [wp, wt];
}

/** Finale bar thresholds: when each stage of the long scripted flight begins. Mirrors `GrandFinale.tsx`'s choreography. */
export const FINALE_BARS = { dance: 4, jump: 12, circle: 16, end: 22 };

function desired(area: AreaId, time: number): [THREE.Vector3, THREE.Vector3, number] {
  const b = festivalAudio.beat();
  if (area === 'finale') {
    const bar = b / 4;
    let a: number;
    let r: number;
    let h: number;
    let ty = 3.4;
    let cut: number;
    if (bar < FINALE_BARS.dance) { a = -0.5 + bar * 0.1; r = 33 - bar * 2; h = 17 - bar * 1.8; cut = 0; }
    else if (bar < FINALE_BARS.jump) { a = (bar - 4) * 0.22 - 0.4; r = 20; h = 7; cut = 1; }
    else if (bar < FINALE_BARS.circle) { a = 0.6 - (bar - 8) * 0.18; r = 14.5; h = 4.2; ty = 2.6; cut = 2; }
    else if (bar < FINALE_BARS.end) { a = -0.25 + (bar - 12) * 0.12; r = 25; h = 5; ty = 8; cut = 3; }
    else {
      const p = Math.min(1, (bar - 16) / 7);
      const e = p * p * (3 - 2 * p);
      a = -0.12 * (1 - e) + Math.sin(time * 0.1) * 0.1 * p;
      r = 22 + e * 20;
      h = 14 + e * 7;
      ty = 3 + e * 8;
      cut = 4;
    }
    return [new THREE.Vector3(Math.sin(a) * r, h, Math.cos(a) * r), new THREE.Vector3(0, ty, 0), cut];
  }
  const list = SHOTS[area];
  if (!list) return [new THREE.Vector3(0, 10, 20), new THREE.Vector3(0, 4, 0), 0];
  const every = area === 'singing' || area === 'garden' ? 8 : 4;
  const idx = Math.floor(Math.floor(b / 4) / every) % list.length;
  const [p, t] = worldShot(area as Exclude<AreaId, 'finale'>, list[idx]);
  p.x += Math.sin(time * 0.31) * 0.8;
  p.y += Math.sin(time * 0.43) * 0.35;
  p.z += Math.cos(time * 0.27) * 0.8;
  return [p, t, idx];
}

export interface FestivalCameraDirectorProps {
  /** From `useMotionOK()` at the call site, inverted (true = reduce motion). Slows the whole director. */
  reduced: boolean;
  /** Mirrors `SceneCanvas`'s pause-when-hidden: no time accumulates and no camera motion runs while true. */
  paused: boolean;
}

/** Scripted camera + pointer-drag-orbit + pinch-zoom for the whole festival. One instance per mounted scene. */
export function FestivalCameraDirector({ reduced, paused }: FestivalCameraDirectorProps) {
  const { camera, gl, size } = useThree();
  const area = useFestivalStore((s) => s.area);
  const run = useFestivalStore((s) => s.run);
  const s = useMemo(
    () => ({
      pos: new THREE.Vector3(30, 30, 62),
      tgt: new THREE.Vector3(0, 8, -20),
      from: new THREE.Vector3(),
      fromT: new THREE.Vector3(),
      start: -1,
      dur: 0,
      shot: -1,
      arc: 0,
      yaw: 0,
      pitch: 0,
      zoom: 1,
    }),
    [],
  );
  const pending = useRef(true);

  useEffect(() => {
    pending.current = true;
    s.yaw = s.pitch = 0;
    s.zoom = 1;
  }, [area, run, s]);

  useEffect(() => {
    const el = gl.domElement;
    const pts = new Map<number, [number, number]>();
    let pinch = 0;
    const down = (e: PointerEvent) => { pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; };
    const move = (e: PointerEvent) => {
      const o = pts.get(e.pointerId);
      if (!o) return;
      if (pts.size === 1) {
        s.yaw = THREE.MathUtils.clamp(s.yaw - (e.clientX - o[0]) * 0.005, -1.3, 1.3);
        s.pitch = THREE.MathUtils.clamp(s.pitch + (e.clientY - o[1]) * 0.003, -0.15, 0.6);
      }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) s.zoom = THREE.MathUtils.clamp((s.zoom * pinch) / d, 0.65, 1.35);
        pinch = d;
      }
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; };
    const wheel = (e: WheelEvent) => { s.zoom = THREE.MathUtils.clamp(s.zoom + e.deltaY * 0.0007, 0.65, 1.35); };
    el.addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: true });
    return () => {
      el.removeEventListener('pointerdown', down);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    };
  }, [gl, s]);

  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }, dt) => {
    if (paused) return;
    const t = clock.elapsedTime;
    const [p, tg, shot] = desired(area, reduced ? t * 0.35 : t);
    const aspect = size.width / size.height;
    const fit = aspect < 1.25 ? Math.min(2.1, Math.pow(1.25 / aspect, area === 'garden' ? 0.78 : 0.55)) : 1;
    if (pending.current || (shot !== s.shot && s.start < 0)) {
      const travel = pending.current;
      s.from.copy(s.pos);
      s.fromT.copy(s.tgt);
      s.start = t;
      s.dur = travel ? 3.6 : reduced ? 4 : 2.2;
      s.arc = travel ? Math.min(14, s.pos.distanceTo(p) * 0.22) : 0;
      pending.current = false;
    }
    s.shot = shot;
    if (s.start >= 0) {
      const k = Math.min(1, (t - s.start) / s.dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      s.pos.lerpVectors(s.from, p, e);
      s.pos.y += Math.sin(e * Math.PI) * s.arc;
      s.tgt.lerpVectors(s.fromT, tg, e);
      if (k >= 1) s.start = -1;
    } else {
      const k = 1 - Math.exp(-Math.min(dt, 0.1) * 4);
      s.pos.lerp(p, k);
      s.tgt.lerp(tg, k);
    }
    s.yaw *= Math.exp(-dt * 0.12);
    s.pitch *= Math.exp(-dt * 0.12);
    v.copy(s.pos).sub(s.tgt).multiplyScalar(fit * s.zoom);
    v.applyAxisAngle(camera.up, s.yaw);
    v.y += s.pitch * v.length() * 0.6;
    camera.position.copy(s.tgt).add(v);
    camera.position.y = Math.max(1.4, camera.position.y);
    camera.lookAt(s.tgt);
    const fov = aspect < 1 ? 56 : 48;
    if ('fov' in camera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    useFestivalStore.getState().tickTour();
  });

  return null;
}
