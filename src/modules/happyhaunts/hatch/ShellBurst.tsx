import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry } from '@/three/kit/builders';

interface Piece {
  vx: number;
  vy: number;
  vz: number;
  spin: number;
}

/** At most 40 pieces, instanced into one draw call. Plays once when `runId` changes, then disappears. */
export function ShellBurst({ position, color, runId, calm }: { position: [number, number, number]; color: string; runId: number; calm: boolean }) {
  const count = 24;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const pieces = useMemo<Piece[]>(() => {
    const rand = mulberry(99);
    return Array.from({ length: count }, () => ({
      vx: (rand() - 0.5) * 3.2,
      vy: 2 + rand() * 2.4,
      vz: (rand() - 0.5) * 3.2,
      spin: (rand() - 0.5) * 10,
    }));
  }, [count]);
  const t0 = useRef(-10);
  const seen = useRef(runId);
  const o = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (runId !== seen.current && runId > 0) {
      seen.current = runId;
      t0.current = calm ? -10 : performance.now() / 1000;
    }
  }, [runId, calm]);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      o.position.set(0, -10, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [count, o]);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.elapsedTime - t0.current;
    const visible = t >= 0 && t < 1.1;
    m.visible = visible;
    if (!visible) return;
    pieces.forEach((p, i) => {
      o.position.set(p.vx * t, p.vy * t - 4 * t * t, p.vz * t);
      o.rotation.set(p.spin * t, p.spin * t * 0.7, 0);
      o.scale.setScalar(Math.max(0, 1 - t * 0.8));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={position}>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
        <tetrahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </instancedMesh>
    </group>
  );
}
