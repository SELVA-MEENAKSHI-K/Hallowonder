import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildStar } from './harnessBuilders';

/** DEVELOPMENT ONLY. A golden wishing star that turns slowly and bobs. Draw it inside a Pickable. */
export function HarnessWishingStar({ lit, calm, glow, phase = 0 }: { lit: boolean; calm: boolean; glow: THREE.Texture; phase?: number }) {
  const geo = useMemo(() => buildStar(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const g = useRef<THREE.Group>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  const k = useRef(1);
  useFrame((s) => {
    const o = g.current;
    if (!o) return;
    const t = s.clock.elapsedTime + phase;
    o.position.y = calm ? 0 : Math.sin(t * 1.3) * 0.08;
    o.rotation.y = calm ? 0.4 : t * 0.6;
    o.rotation.z = calm ? 0 : Math.sin(t * 0.9) * 0.12;
    k.current += ((lit ? 1.3 : 1) - k.current) * 0.2;
    o.scale.setScalar(k.current);
    if (halo.current) halo.current.opacity = lit ? 0.95 : 0.6;
  });
  return (
    <>
      <group ref={g}>
        <mesh geometry={geo}>
          <meshStandardMaterial color="#ffd24a" emissive="#ffb300" emissiveIntensity={lit ? 2.6 : 1.7} roughness={0.35} />
        </mesh>
        <sprite scale={[1.7, 1.7, 1]}>
          <spriteMaterial ref={halo} map={glow} color="#ffd24a" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      </group>
      <mesh visible={false}>
        <sphereGeometry args={[0.55, 8, 6]} />
        <meshBasicMaterial />
      </mesh>
    </>
  );
}
