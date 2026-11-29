import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Blob } from './builders';

interface Props {
  blobs: Blob[];
  /** The soft round gradient from `makeGlow`. */
  glow: THREE.Texture;
  ground: (x: number, z: number) => number;
  color?: string;
  opacity?: number;
}

/** Soft contact shadows: flat dark discs on the ground under solid objects. One instanced draw call for all of them. */
export function SoftShadows({ blobs, glow, ground, color = '#1a0b4a', opacity = 0.5 }: Props) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    blobs.forEach((b, i) => {
      o.position.set(b.x, ground(b.x, b.z) + 0.05, b.z);
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.scale.setScalar(b.r * 2);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [blobs, ground]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, blobs.length]} frustumCulled={false} renderOrder={1}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={glow} color={color} transparent opacity={opacity} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </instancedMesh>
  );
}
