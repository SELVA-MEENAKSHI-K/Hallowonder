import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildPumpkin } from './harnessBuilders';

/**
 * DEVELOPMENT ONLY. The big friendly jack-o'-lantern on the pedestal. It turns as you scroll and glows when touched.
 * Draw it inside a Pickable positioned at its centre.
 */
export function HarnessPumpkin({ lit, smooth, calm }: { lit: boolean; smooth: MutableRefObject<number>; calm: boolean }) {
  const geo = useMemo(() => buildPumpkin(), []);
  useEffect(
    () => () => {
      geo.body.dispose();
      geo.face.dispose();
    },
    [geo],
  );
  const turn = useRef<THREE.Group>(null);
  const hover = useRef(0);
  useFrame((s) => {
    const g = turn.current;
    if (!g) return;
    g.rotation.y = smooth.current * Math.PI * 4;
    // a slow breathing, off in calm mode
    const k = calm ? 1 : 1 + Math.sin(s.clock.elapsedTime * 1.6) * 0.012;
    hover.current += ((lit ? 1.12 : 1) - hover.current) * 0.2;
    g.scale.setScalar(hover.current * k);
  });
  return (
    <>
      <group ref={turn}>
        <mesh geometry={geo.body} castShadow receiveShadow scale={0.95}>
          <meshStandardMaterial vertexColors roughness={0.5} metalness={0.02} emissive="#ff6a10" emissiveIntensity={lit ? 0.5 : 0.12} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={geo.face} scale={0.95}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
      </group>
      {/* a generous invisible touch target (it is never drawn) */}
      <mesh visible={false}>
        <sphereGeometry args={[1.05, 8, 6]} />
        <meshBasicMaterial />
      </mesh>
    </>
  );
}
