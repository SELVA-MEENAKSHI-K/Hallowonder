import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildJarCork, buildJarInner } from './harnessBuilders';

/** DEVELOPMENT ONLY. A glass jar of fireflies that circle inside it. Draw it inside a Pickable. */
export function HarnessFireflyJar({ lit, calm, glow, phase = 0 }: { lit: boolean; calm: boolean; glow: THREE.Texture; phase?: number }) {
  const inner = useMemo(() => buildJarInner(), []);
  const cork = useMemo(() => buildJarCork(), []);
  useEffect(
    () => () => {
      inner.dispose();
      cork.dispose();
    },
    [inner, cork],
  );
  const g = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  const k = useRef(1);
  useFrame((s) => {
    const o = g.current;
    if (!o) return;
    const t = s.clock.elapsedTime + phase;
    o.position.y = calm ? 0 : Math.sin(t * 1.2) * 0.09;
    o.rotation.z = calm ? 0 : Math.sin(t * 0.7) * 0.08;
    if (spin.current) spin.current.rotation.y = calm ? 0 : t * 1.4;
    k.current += ((lit ? 1.25 : 1) - k.current) * 0.2;
    o.scale.setScalar(k.current);
    if (halo.current) halo.current.opacity = lit ? 0.9 : 0.5;
  });
  return (
    <>
      <group ref={g}>
        <mesh ref={spin} geometry={inner}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
        <mesh geometry={cork}>
          <meshStandardMaterial vertexColors roughness={0.8} />
        </mesh>
        <mesh renderOrder={2}>
          <sphereGeometry args={[0.36, 20, 14]} />
          <meshStandardMaterial color="#d8fff2" emissive="#8fe3c0" emissiveIntensity={0.5} transparent opacity={0.28} roughness={0.08} depthWrite={false} />
        </mesh>
        <sprite scale={[1.5, 1.5, 1]}>
          <spriteMaterial ref={halo} map={glow} color="#8fe3c0" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      </group>
      <mesh visible={false}>
        <sphereGeometry args={[0.5, 8, 6]} />
        <meshBasicMaterial />
      </mesh>
    </>
  );
}
