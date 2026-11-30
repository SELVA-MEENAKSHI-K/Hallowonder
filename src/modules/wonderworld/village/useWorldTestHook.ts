import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { pickableIds } from '@/three/world/Pickable';
import type { LandmarkSet } from './landmarkSet';

/** What the browser tests can read. Present only with `?debug=1` or `localStorage hw.e2e=1`, like the performance probe. */
export interface WorldTestApi {
  index: () => number;
  awake: () => string | null;
  camera: () => { x: number; y: number; z: number; fov: number; dx: number; dy: number; dz: number };
  /** Landmark centres in world space, in road order. */
  landmarks: () => { id: string; x: number; y: number; z: number }[];
  pickables: () => string[];
  /** Page pixel of a point on a landmark (its middle, 3 units up), or null. */
  screenOf: (id: string) => { x: number; y: number } | null;
}

declare global {
  interface Window {
    __hwWorld?: WorldTestApi;
  }
}

function enabled(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('debug') === '1' || window.localStorage.getItem('hw.e2e') === '1';
  } catch {
    return false;
  }
}

export function useWorldTestHook(set: LandmarkSet, index: number, awakeId: string | null) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const latest = useRef({ index, awakeId });
  latest.current = { index, awakeId };
  useEffect(() => {
    if (!enabled()) return;
    const dir = new THREE.Vector3();
    const p = new THREE.Vector3();
    const api: WorldTestApi = {
      index: () => latest.current.index,
      awake: () => latest.current.awakeId,
      camera: () => {
        camera.getWorldDirection(dir);
        return { x: camera.position.x, y: camera.position.y, z: camera.position.z, fov: camera.fov, dx: dir.x, dy: dir.y, dz: dir.z };
      },
      landmarks: () => set.items.map((i) => ({ id: i.id, x: i.pose.x, y: i.pose.y, z: i.pose.z })),
      pickables: () => pickableIds(),
      screenOf: (id) => {
        const it = set.items.find((i) => i.id === id);
        if (!it) return null;
        camera.updateMatrixWorld();
        p.set(it.pose.x, it.pose.y + 3, it.pose.z).project(camera);
        const rect = document.querySelector('[data-testid=hub-scene] canvas')?.getBoundingClientRect();
        if (!rect) return null;
        return { x: rect.left + ((p.x + 1) / 2) * rect.width, y: rect.top + ((1 - p.y) / 2) * rect.height };
      },
    };
    window.__hwWorld = api;
    return () => {
      if (window.__hwWorld === api) delete window.__hwWorld;
    };
  }, [camera, set]);
}
