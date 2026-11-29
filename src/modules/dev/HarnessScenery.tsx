import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Quality } from '@/lib/device';
import { buildScenery, groundY, mulberry } from './harnessBuilders';

interface Props {
  quality: Quality;
  calm: boolean;
  /** 0..1 share of the full firefly count for this device tier. */
  particles: number;
  /** A soft round gradient (white in the middle, clear at the edge), shared by the soft shadows and the fireflies. */
  glow: THREE.Texture;
}

/** Drifting fireflies. They hold still in calm mode. */
function Fireflies({ count, calm, glow }: { count: number; calm: boolean; glow: THREE.Texture }) {
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const data = useMemo(() => {
    const rand = mulberry(777);
    const base = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = 2 + rand() * 13;
      base[i * 3] = Math.cos(a) * r;
      base[i * 3 + 1] = groundY(Math.cos(a) * r, Math.sin(a) * r) + 0.5 + rand() * 3.2;
      base[i * 3 + 2] = Math.sin(a) * r;
      phase[i] = rand() * 20;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
    return { base, phase };
  }, [count, geo]);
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
      <pointsMaterial map={glow} color="#fff3a8" size={0.42} sizeAttenuation transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
}

/**
 * DEVELOPMENT ONLY. The "Moonlit Hollow" test set: hills, forest, a crooked house, a star gate, mushrooms and a pumpkin patch.
 * Four draw calls for the whole set (ground, solids, glowing parts, soft shadows) plus the fireflies.
 */
export function HarnessScenery({ quality, calm, particles, glow }: Props) {
  const set = useMemo(() => buildScenery(quality), [quality]);
  useEffect(() => () => set.dispose(), [set]);
  const blobs = useRef<THREE.InstancedMesh>(null);

  // soft contact shadows: flat dark discs on the ground under every solid object (they cost one draw call in total)
  useLayoutEffect(() => {
    const m = blobs.current;
    if (!m) return;
    const o = new THREE.Object3D();
    set.blobs.forEach((b, i) => {
      o.position.set(b.x, groundY(b.x, b.z) + 0.05, b.z);
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.scale.setScalar(b.r * 2);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [set]);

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
      <instancedMesh ref={blobs} args={[undefined, undefined, set.blobs.length]} frustumCulled={false} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={glow} color="#1a0b4a" transparent opacity={0.5} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </instancedMesh>
      <Fireflies count={Math.max(20, Math.round(120 * particles))} calm={calm} glow={glow} />
    </>
  );
}
