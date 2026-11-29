import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { Quality } from '@/lib/device';
import { Fireflies } from '@/three/kit/Fireflies';
import { SoftShadows } from '@/three/kit/SoftShadows';
import type { V3 } from '@/three/kit/builders';
import { buildScenery, groundY } from './harnessBuilders';

interface Props {
  quality: Quality;
  calm: boolean;
  /** 0..1 share of the full firefly count for this device tier. */
  particles: number;
  /** A soft round gradient (white in the middle, clear at the edge), shared by the soft shadows and the fireflies. */
  glow: THREE.Texture;
}

/** Where fireflies start: a ring of the clearing, low over the ground. */
const spawn = (rand: () => number): V3 => {
  const a = rand() * Math.PI * 2;
  const r = 2 + rand() * 13;
  return [Math.cos(a) * r, groundY(Math.cos(a) * r, Math.sin(a) * r) + 0.5 + rand() * 3.2, Math.sin(a) * r];
};

/**
 * DEVELOPMENT ONLY. The "Moonlit Hollow" test set: hills, forest, a crooked house, a star gate, mushrooms and a pumpkin patch.
 * Four draw calls for the whole set (ground, solids, glowing parts, soft shadows) plus the fireflies.
 */
export function HarnessScenery({ quality, calm, particles, glow }: Props) {
  const set = useMemo(() => buildScenery(quality), [quality]);
  useEffect(() => () => set.dispose(), [set]);
  return (
    <>
      <mesh geometry={set.terrain} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <mesh geometry={set.solid} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.85} flatShading />
      </mesh>
      <mesh geometry={set.glow}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <SoftShadows blobs={set.blobs} glow={glow} ground={groundY} />
      <Fireflies count={Math.max(20, Math.round(120 * particles))} calm={calm} glow={glow} spawn={spawn} />
    </>
  );
}
