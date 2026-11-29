import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildSky } from './dressing';
import { pathX } from '@/lib/terrain';

const ISLANDS: [number, number, number][] = [
  [-24, 15, -30],
  [26, 17, -54],
];

/**
 * The sky carried over from the old hub: drifting clouds, two floating islands (one with a tree, one with a pumpkin) and butterflies.
 * Each group is one merged draw call. Everything holds still in calm mode.
 */
export function SkyProps({ calm }: { calm: boolean }) {
  const sky = useMemo(() => buildSky(), []);
  useEffect(() => () => sky.dispose(), [sky]);
  const clouds = useRef<THREE.Mesh>(null);
  const islands = useRef<(THREE.Mesh | null)[]>([]);
  const flutter = useRef<THREE.Mesh>(null);
  const cx = pathX(19) + 1;

  useFrame((s) => {
    if (calm) return;
    const t = s.clock.elapsedTime;
    if (clouds.current) clouds.current.position.x = Math.sin(t * 0.03) * 6;
    islands.current.forEach((m, i) => {
      if (m) m.position.y = ISLANDS[i][1] + Math.sin(t * 0.7 + i * 2) * 0.25;
    });
    const f = flutter.current;
    if (f) {
      f.position.set(cx + Math.cos(t * 0.5) * 2.5, 2.4 + Math.sin(t * 1.1) * 0.4, 19 + Math.sin(t * 0.65) * 1.5);
      f.rotation.y = -t * 0.5 + Math.PI / 2;
      f.scale.y = 0.75 + 0.25 * Math.sin(t * 14);
    }
  });

  return (
    <>
      <mesh ref={clouds} geometry={sky.clouds}>
        <meshBasicMaterial vertexColors transparent opacity={0.9} depthWrite={false} />
      </mesh>
      {sky.islands.map((g, i) => (
        <mesh
          key={i}
          ref={(m) => {
            islands.current[i] = m;
          }}
          geometry={g}
          position={ISLANDS[i]}
        >
          <meshStandardMaterial vertexColors roughness={0.9} flatShading />
        </mesh>
      ))}
      <mesh ref={flutter} geometry={sky.butterflies} position={[cx, 2.4, 19]}>
        <meshBasicMaterial vertexColors side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </>
  );
}
