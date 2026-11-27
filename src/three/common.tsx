import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSettings } from '@/store/useSettings';

/** 1 normally, a small value when "calm motion" is on. Read inside useFrame (no re-renders). */
export const motionScale = () => (useSettings.getState().calmMotion ? 0.12 : 1);

type V3 = [number, number, number];

interface BobProps {
  children: ReactNode;
  position?: V3;
  rotation?: V3;
  scale?: number | V3;
  amp?: number;
  speed?: number;
  phase?: number;
  sway?: number;
}
/** Gentle floating + swaying wrapper. */
export function Bob({ children, position = [0, 0, 0], rotation, scale = 1, amp = 0.15, speed = 1, phase = 0, sway = 0 }: BobProps) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const m = motionScale();
    const t = clock.elapsedTime * speed + phase;
    g.position.y = position[1] + Math.sin(t) * amp * m;
    if (sway) g.rotation.z = (rotation?.[2] ?? 0) + Math.sin(t * 0.8) * sway * m;
  });
  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      {children}
    </group>
  );
}

/** Slowly spins children around Y. */
export function Spin({ children, speed = 0.5, position }: { children: ReactNode; speed?: number; position?: V3 }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * speed * motionScale();
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

/** Gradually drifts light colour/intensity for ambient lighting changes (< 0.2 Hz). */
export function AmbientDrift({ colorA, colorB, base = 0.8, range = 0.15, speed = 0.12 }: { colorA: string; colorB: string; base?: number; range?: number; speed?: number }) {
  const ref = useRef<THREE.HemisphereLight>(null);
  const a = useRef(new THREE.Color(colorA));
  const b = useRef(new THREE.Color(colorB));
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const k = (Math.sin(clock.elapsedTime * speed * Math.PI * 2) + 1) / 2;
    ref.current.color.copy(a.current).lerp(b.current, k * motionScale());
    ref.current.intensity = base + Math.sin(clock.elapsedTime * speed * 2) * range * motionScale();
  });
  return <hemisphereLight ref={ref} args={[colorA, '#2a1b6e', base]} />;
}

export const toonish = { roughness: 0.55, metalness: 0 } as const;
