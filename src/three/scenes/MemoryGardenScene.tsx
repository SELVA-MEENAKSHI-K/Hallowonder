import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { SkyDome } from '../Sky';
import { AmbientDrift, Bob, motionScale } from '../common';
import { Butterfly, Cloud, Ground, Lantern } from '../props';
import { useQuality } from '../SceneCanvas';
import { PLANT_BY_ID } from '@/content/memory';
import type { Memory } from '@/types';

const HEIGHT = [0.12, 0.45, 0.85, 1.25];

function Plant({ m, selected, onSelect, position }: { m: Memory; selected: boolean; onSelect: () => void; position: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  const color = PLANT_BY_ID[m.plant]?.color ?? m.color;
  const h = HEIGHT[Math.max(0, Math.min(3, m.growth))];
  const [hover, setHover] = useState(false);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.rotation.z = Math.sin(clock.elapsedTime * 0.9 + position[0]) * 0.05 * motionScale();
    const s = THREE.MathUtils.lerp(g.current.scale.x, hover || selected ? 1.15 : 1, 0.1);
    g.current.scale.setScalar(s);
  });
  const bloom = m.growth >= 2;
  const big = m.growth >= 3;
  return (
    <group position={position}>
      <mesh position={[0, 0.04, 0]} scale={[1, 0.4, 1]}><sphereGeometry args={[0.28, 12, 8]} /><meshStandardMaterial color="#7a5a3a" roughness={1} /></mesh>
      <group ref={g}>
        {m.growth > 0 && (
          <>
            <mesh position={[0, h / 2, 0]}><cylinderGeometry args={[0.025, 0.04, h, 6]} /><meshStandardMaterial color="#4fb37a" /></mesh>
            {[-1, 1].map((s) => <mesh key={s} position={[s * 0.1, h * 0.45, 0]} rotation={[0, 0, s * 0.8]} scale={[1, 0.35, 0.5]}><sphereGeometry args={[0.13, 8, 6]} /><meshStandardMaterial color="#6fcf97" /></mesh>)}
          </>
        )}
        {m.growth === 0 && <mesh position={[0, 0.14, 0]}><sphereGeometry args={[0.05, 8, 6]} /><meshStandardMaterial color="#ffe58a" emissive="#ffd24a" emissiveIntensity={0.8} /></mesh>}
        {bloom && (
          <group position={[0, h + 0.05, 0]} scale={big ? 1.35 : 1}>
            {m.plant === 'sunflower' && <>{Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[Math.cos((i / 10) * 6.28) * 0.2, Math.sin((i / 10) * 6.28) * 0.2, 0]} rotation={[0, 0, (i / 10) * 6.28]} scale={[1.6, 0.6, 0.3]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} /></mesh>)}<mesh position={[0, 0, 0.03]}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#7a4a2a" /></mesh></>}
            {m.plant === 'marigold' && <>{Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * 0.1 * (i % 3), Math.sin(i * 2.4) * 0.1 * (i % 3), (i % 3) * 0.04]}><sphereGeometry args={[0.13, 8, 6]} /><meshStandardMaterial color={i % 2 ? '#ff8a1f' : color} emissive={color} emissiveIntensity={0.5} /></mesh>)}</>}
            {m.plant === 'moonflower' && <><mesh><sphereGeometry args={[0.22, 14, 10]} /><meshStandardMaterial color="#e6dcff" emissive={color} emissiveIntensity={1.4} /></mesh><mesh scale={2.2}><sphereGeometry args={[0.2, 10, 8]} /><meshBasicMaterial color={color} transparent opacity={0.12} depthWrite={false} /></mesh></>}
            {m.plant === 'pumpkinvine' && <mesh position={[0, -0.05, 0]} scale={[1, 0.8, 1]}><sphereGeometry args={[0.24, 12, 10]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} /></mesh>}
            {m.plant === 'starbloom' && <mesh><octahedronGeometry args={[0.24, 0]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} /></mesh>}
            {m.plant === 'rosebud' && <>{[0, 1, 2].map((i) => <mesh key={i} position={[0, 0, 0]} scale={1 - i * 0.28}><sphereGeometry args={[0.2, 10, 8]} /><meshStandardMaterial color={i % 2 ? '#ff5d9e' : color} emissive={color} emissiveIntensity={0.3} /></mesh>)}</>}
            {!['sunflower', 'marigold', 'moonflower', 'pumpkinvine', 'starbloom', 'rosebud'].includes(m.plant) && <mesh><sphereGeometry args={[0.2, 10, 8]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} /></mesh>}
          </group>
        )}
      </group>
      {big && <Sparkles count={8} scale={[0.8, 1.6, 0.8]} position={[0, 0.9, 0]} size={3} speed={0.4} color={color} />}
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[0.42, 0.5, 28]} /><meshBasicMaterial color="#ffd24a" /></mesh>
      )}
      <mesh position={[0, 0.5, 0]} onClick={(e) => { e.stopPropagation(); onSelect(); }} onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}>
        <cylinderGeometry args={[0.38, 0.38, 1.4, 8]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}

function Rig() {
  const { camera } = useThree();
  useEffect(() => { camera.position.set(0, 5, 9); }, [camera]);
  return null;
}

export function gardenPosition(i: number): [number, number, number] {
  const a = i * 2.39996;
  const r = 1.3 + 0.62 * Math.sqrt(i) * 1.6;
  return [Math.cos(a) * r, 0, Math.sin(a) * r * 0.75 + 0.3];
}

export function MemoryGardenScene({ memories, achievements, selectedId, onSelect }: { memories: Memory[]; achievements: number; selectedId: string | null; onSelect: (id: string) => void }) {
  const q = useQuality();
  const shown = memories.slice(0, 48);
  return (
    <>
      <color attach="background" args={['#6b4bb8']} />
      <fog attach="fog" args={['#c58fe0', 18, 48]} />
      <SkyDome top="#3b2a8c" mid="#b78be0" bottom="#ffe1b8" />
      <AmbientDrift colorA="#fff2d6" colorB="#ffd0f0" base={1.15} range={0.2} speed={0.08} />
      <directionalLight position={[-4, 8, 5]} intensity={1.2} color="#ffe9c0" />
      <Sparkles count={Math.round(70 * q.particles)} scale={[14, 5, 12]} position={[0, 2.5, 0]} size={4} speed={0.25} color="#ffe58a" />
      <Rig />
      <Ground color="#8fe3c0" radius={13} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-5.5, 0.015, -3]}><circleGeometry args={[1.8, 30]} /><meshStandardMaterial color="#8ecbff" roughness={0.2} metalness={0.2} /></mesh>
      {shown.map((m, i) => (
        <Plant key={m.id} m={m} selected={selectedId === m.id} onSelect={() => onSelect(m.id)} position={gardenPosition(i)} />
      ))}
      {shown.length === 0 && (
        <group position={[0, 0, 1]}>
          <mesh position={[0, 0.06, 0]} scale={[1, 0.4, 1]}><sphereGeometry args={[0.5, 12, 8]} /><meshStandardMaterial color="#7a5a3a" roughness={1} /></mesh>
          <mesh position={[0, 0.3, 0]}><sphereGeometry args={[0.09, 8, 6]} /><meshStandardMaterial color="#ffe58a" emissive="#ffd24a" emissiveIntensity={1} /></mesh>
        </group>
      )}
      {Array.from({ length: Math.min(11, achievements) }, (_, i) => {
        const a = (i / 10) * Math.PI - Math.PI;
        return (
          <Bob key={i} position={[Math.cos(a) * 6.5, 3.2 + Math.sin(i * 1.3) * 0.5, -3.5 + Math.sin(a) * -1.5]} amp={0.2} speed={0.7} phase={i}>
            <Lantern scale={1.5} color={['#ffd24a', '#ff9bd8', '#8fe3c0', '#b9a4ff'][i % 4]} phase={i} />
          </Bob>
        );
      })}
      {Array.from({ length: Math.min(6, memories.length) }, (_, i) => (
        <Butterfly key={i} center={[(i - 2.5) * 1.6, 1.8, 0]} radius={2 + (i % 3)} color={['#ffb3d1', '#ffd24a', '#b9a4ff', '#ff9bd8', '#8ecbff', '#ff8a1f'][i]} phase={i * 1.4} />
      ))}
      <Cloud position={[-8, 7, -9]} scale={2} seed={3} color="#ffe9f4" />
      <Cloud position={[8, 8, -11]} scale={2.4} seed={8} color="#fff4e0" />
      <OrbitControls enablePan={false} minDistance={6} maxDistance={15} minPolarAngle={0.5} maxPolarAngle={1.45} target={[0, 0.6, 0]} enableDamping />
    </>
  );
}
