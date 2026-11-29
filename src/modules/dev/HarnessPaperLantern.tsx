import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildLantern } from './harnessBuilders';

/** DEVELOPMENT ONLY. A pink paper lantern that sways in the air. Draw it inside a Pickable. */
export function HarnessPaperLantern({ lit, calm, glow, phase = 0 }: { lit: boolean; calm: boolean; glow: THREE.Texture; phase?: number }) {
  const geo = useMemo(() => buildLantern(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const g = useRef<THREE.Group>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  const k = useRef(1);
  useFrame((s) => {
    const o = g.current;
    if (!o) return;
    const t = s.clock.elapsedTime + phase;
    o.position.y = calm ? 0 : Math.sin(t * 1.1) * 0.1;
    o.rotation.z = calm ? 0 : Math.sin(t * 0.8) * 0.1;
    o.rotation.y = calm ? 0 : t * 0.25;
    k.current += ((lit ? 1.25 : 1) - k.current) * 0.2;
    o.scale.setScalar(k.current);
    if (halo.current) halo.current.opacity = lit ? 0.9 : 0.5;
  });
  return (
    <>
      <group ref={g}>
        <mesh geometry={geo}>
          <meshBasicMaterial vertexColors toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        <sprite scale={[1.8, 1.8, 1]}>
          <spriteMaterial ref={halo} map={glow} color="#ff8ec6" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      </group>
      <mesh visible={false}>
        <sphereGeometry args={[0.55, 8, 6]} />
        <meshBasicMaterial />
      </mesh>
    </>
  );
}
