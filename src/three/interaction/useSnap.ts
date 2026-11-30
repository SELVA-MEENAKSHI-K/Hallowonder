import { useEffect, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { settled, springStep, type Spring } from './snapCore';

type V3 = [number, number, number];

/**
 * Moves an object to `target` with a springy settle (for example a costume flying onto a friend). In calm mode it jumps straight there.
 * Does nothing once it has settled, and allocates nothing per frame.
 */
export function useSnap(ref: RefObject<THREE.Object3D>, target: V3, { calm, onSettled }: { calm: boolean; onSettled?: () => void }) {
  const sp = useRef<[Spring, Spring, Spring] | null>(null);
  const done = useRef(true);
  const key = `${target[0]},${target[1]},${target[2]}`;
  useEffect(() => {
    const o = ref.current;
    if (!o) return;
    if (!sp.current) sp.current = [{ x: o.position.x, v: 0 }, { x: o.position.y, v: 0 }, { x: o.position.z, v: 0 }];
    done.current = false;
    if (calm) {
      o.position.set(target[0], target[1], target[2]);
      sp.current = [{ x: target[0], v: 0 }, { x: target[1], v: 0 }, { x: target[2], v: 0 }];
      done.current = true;
      onSettled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, calm]);

  useFrame((_, dt) => {
    const o = ref.current;
    const s = sp.current;
    if (!o || !s || done.current) return;
    for (let i = 0; i < 3; i++) s[i] = springStep(s[i], target[i], dt);
    o.position.set(s[0].x, s[1].x, s[2].x);
    if (settled(s[0], target[0]) && settled(s[1], target[1]) && settled(s[2], target[2])) {
      o.position.set(target[0], target[1], target[2]);
      done.current = true;
      onSettled?.();
    }
  });
}
