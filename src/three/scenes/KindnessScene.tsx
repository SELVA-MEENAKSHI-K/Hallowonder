import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { SkyDome } from '../Sky';
import { AmbientDrift, Bob, motionScale } from '../common';
import { FlagLine } from '../environments/parts';
import { CharacterModel } from '../CharacterModel';
import { Cloud, Ground, Pumpkin } from '../props';
import { useQuality } from '../SceneCanvas';

function Rig() {
  const { camera, pointer } = useThree();
  useEffect(() => { camera.position.set(0, 2.8, 9.5); }, [camera]);
  useFrame(() => {
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 1.2 * motionScale(), 0.04);
    camera.lookAt(0, 2.2, 0);
  });
  return null;
}

function Tent({ position, c1, c2 }: { position: [number, number, number]; c1: string; c2: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[1.2, 1.3, 1.4, 12]} /><meshStandardMaterial color={c1} /></mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[0, 1.9, 0]} rotation={[0, (i / 6) * Math.PI * 2, 0]}>
          <coneGeometry args={[1.45, 1.4, 12, 1, false, (i / 6) * Math.PI * 2, Math.PI / 3]} />
          <meshStandardMaterial color={i % 2 ? c1 : c2} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, 2.8, 0]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={1} /></mesh>
    </group>
  );
}

/** A carnival with a string of lanterns that light up, one for each kind deed. */
export function KindnessScene({ lit, total = 12 }: { lit: number; total?: number }) {
  const q = useQuality();
  const cols = ['#ff7bb8', '#ffd24a', '#8fe3c0', '#b9a4ff', '#ff8a1f', '#8ecbff'];
  return (
    <>
      <color attach="background" args={['#1c1450']} />
      <fog attach="fog" args={['#4b35a8', 16, 46]} />
      <SkyDome top="#1c1450" mid="#6b3bbd" bottom="#ffb3d1" />
      <AmbientDrift colorA="#ffd9ec" colorB="#ffe9a8" base={1.0} />
      <directionalLight position={[3, 8, 6]} intensity={1.0} color="#ffe2c4" />
      <Stars radius={50} depth={25} count={Math.round(1200 * q.particles)} factor={3} fade speed={0.5} />
      <Sparkles count={Math.round(60 * q.particles)} scale={[16, 6, 8]} position={[0, 3, 0]} size={5} speed={0.3} color="#ffb3d1" />
      <Rig />
      <Ground color="#ffb3d1" radius={12} />
      <Tent position={[-5.2, 0, -2]} c1="#ff7bb8" c2="#ffffff" />
      <Tent position={[5.4, 0, -2.6]} c1="#7c4dff" c2="#ffd24a" />
      <FlagLine from={[-7, 4.6, -1]} to={[7, 4.6, -1]} count={22} sag={0.8} colors={cols} size={[0.3, 0.38]} seed={5} />
      {/* the lantern string */}
      {Array.from({ length: total }, (_, i) => {
        const t = (i + 0.5) / total;
        const x = -6.4 + t * 12.8;
        const y = 3.7 - Math.sin(t * Math.PI) * 0.7;
        const on = i < lit;
        const c = cols[i % cols.length];
        return (
          <Bob key={i} position={[x, y, 0.5]} amp={0.05} speed={1} phase={i} sway={0.06}>
            <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.01, 0.01, 0.4, 4]} /><meshBasicMaterial color="#ffffff" /></mesh>
            <mesh scale={[1, 1.2, 1]}><sphereGeometry args={[0.28, 14, 12]} /><meshStandardMaterial color={on ? c : '#8a7fb8'} emissive={on ? c : '#2a1b5e'} emissiveIntensity={on ? 1.7 : 0.1} roughness={0.5} /></mesh>
            {on && <mesh scale={2.4}><sphereGeometry args={[0.28, 10, 8]} /><meshBasicMaterial color={c} transparent opacity={0.1} depthWrite={false} /></mesh>}
          </Bob>
        );
      })}
      <CharacterModel species="ghost" color="#ffffff" accent="#ff7bb8" animation="wave" costume="bowtie" accessory="party-hat" position={[-1.2, 0, 2]} scale={1.3} />
      <CharacterModel species="cat" color="#ffd9a8" accent="#8fe3c0" animation="dance" expression="excited" position={[1.3, 0, 2.2]} scale={1.1} phase={1} />
      <Pumpkin position={[-3.4, 0.3, 2.4]} scale={0.5} face="smile" />
      <Pumpkin position={[3.6, 0.3, 2.6]} scale={0.45} face="happy-eyes" color="#ffd24a" />
      <Cloud position={[-8, 7, -8]} scale={2} seed={2} />
      <Cloud position={[8, 8, -10]} scale={2.2} seed={7} color="#ffd9ec" />
    </>
  );
}
