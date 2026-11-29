import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry, type V3 } from './builders';

interface Props {
  count: number;
  /** Calm motion: the fireflies hold still. */
  calm: boolean;
  glow: THREE.Texture;
  /** Picks one starting point from the seeded random function. */
  spawn: (rand: () => number) => V3;
  seed?: number;
  size?: number;
  color?: string;
}

/** Drifting fireflies as one `Points` draw call. Updates a typed array in place, so nothing is allocated per frame. */
export function Fireflies({ count, calm, glow, spawn, seed = 777, size = 0.42, color = '#fff3a8' }: Props) {
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const data = useMemo(() => {
    const rand = mulberry(seed);
    const base = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const p = spawn(rand);
      base[i * 3] = p[0];
      base[i * 3 + 1] = p[1];
      base[i * 3 + 2] = p[2];
      phase[i] = rand() * 20;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
    return { base, phase };
  }, [count, geo, seed, spawn]);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame((s) => {
    if (calm) return;
    const t = s.clock.elapsedTime;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const ph = data.phase[i];
      arr[i * 3] = data.base[i * 3] + Math.sin(t * 0.35 + ph) * 0.7;
      arr[i * 3 + 1] = data.base[i * 3 + 1] + Math.sin(t * 0.6 + ph * 1.7) * 0.35;
      arr[i * 3 + 2] = data.base[i * 3 + 2] + Math.cos(t * 0.3 + ph * 0.9) * 0.7;
    }
    pos.needsUpdate = true;
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={glow} color={color} size={size} sizeAttenuation transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
}
