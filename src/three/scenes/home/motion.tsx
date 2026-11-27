import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSettings } from '@/store/useSettings';

/**
 * Homepage motion strength. Normal = 1. "Calm motion" keeps a gentle but clearly visible 0.4
 * (the shared helper drops to 0.12, which is almost still), so reduced-motion users still see a living scene.
 */
export const homeMotion = () => (useSettings.getState().calmMotion ? 0.4 : 1);

type V3 = [number, number, number];

/** Floating wrapper with a clearly visible drift, sway and tilt. */
export function Float({ children, position = [0, 0, 0], amp = 0.45, speed = 0.9, phase = 0, yaw = 0.14, tilt = 0.05, scale = 1 }: { children: ReactNode; position?: V3; amp?: number; speed?: number; phase?: number; yaw?: number; tilt?: number; scale?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const m = homeMotion();
    const t = clock.elapsedTime * speed + phase;
    g.current.position.set(position[0] + Math.sin(t * 0.6) * amp * 0.6 * m, position[1] + Math.sin(t) * amp * m, position[2] + Math.cos(t * 0.5) * amp * 0.4 * m);
    g.current.rotation.y = Math.sin(t * 0.5) * yaw * m;
    g.current.rotation.z = Math.sin(t * 0.8) * tilt * m;
  });
  return (
    <group ref={g} position={position} scale={scale}>
      {children}
    </group>
  );
}

/** Flies its child around an ellipse, facing the direction of travel. */
export function Orbit({ children, center, rx = 6, rz = 3, y = 4, bob = 0.6, speed = 0.22, phase = 0 }: { children: ReactNode; center: [number, number]; rx?: number; rz?: number; y?: number; bob?: number; speed?: number; phase?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const m = homeMotion();
    const a = clock.elapsedTime * speed * (0.45 + 0.55 * m) + phase;
    g.current.position.set(center[0] + Math.cos(a) * rx, y + Math.sin(a * 2.3) * bob, center[1] + Math.sin(a) * rz);
    g.current.rotation.y = Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz);
    g.current.rotation.z = Math.sin(a * 2.3) * 0.12;
  });
  return <group ref={g}>{children}</group>;
}
