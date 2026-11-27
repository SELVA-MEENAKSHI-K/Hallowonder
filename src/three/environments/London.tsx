import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Box, Cobbles, Gable, Mover, Windows, type V3 } from './parts';
import { FallingLeaves, Pumpkin, StreetLamp, MagicTree } from '../props';
import { motionScale } from '../common';

/** A Big Ben-inspired clock tower (a friendly model, not a replica). */
function ClockTower({ position }: { position: V3 }) {
  const hands = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (hands.current) hands.current.rotation.z = -clock.elapsedTime * 0.05 * motionScale();
  });
  const stone = '#e0cfa4';
  return (
    <group position={position}>
      <Box position={[0, 2.1, 0]} size={[1.7, 4.2, 1.7]} color={stone} />
      {[-0.55, 0.55].map((x, i) => <Box key={i} position={[x, 2.1, 0.87]} size={[0.06, 4, 0.04]} color="#c9b88a" />)}
      <Box position={[0, 4.9, 0]} size={[1.9, 1.5, 1.9]} color="#d9c795" />
      {/* four clock faces */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((r, i) => (
        <group key={i} rotation={[0, r, 0]}>
          <mesh position={[0, 4.9, 0.97]}>
            <circleGeometry args={[0.62, 28]} />
            <meshStandardMaterial color="#fff6d8" emissive="#ffe9a8" emissiveIntensity={1.3} />
          </mesh>
          <mesh position={[0, 4.9, 0.96]}>
            <torusGeometry args={[0.64, 0.05, 8, 28]} />
            <meshStandardMaterial color="#c8a24a" emissive="#c8a24a" emissiveIntensity={0.4} />
          </mesh>
          {i === 0 && (
            <group position={[0, 4.9, 0.99]}>
              <Box position={[0, 0.2, 0]} size={[0.05, 0.42, 0.02]} color="#3a2a6c" />
              <group ref={hands}><Box position={[0.14, 0, 0]} size={[0.3, 0.05, 0.02]} color="#3a2a6c" /></group>
            </group>
          )}
        </group>
      ))}
      <Box position={[0, 6.1, 0]} size={[1.6, 0.9, 1.6]} color={stone} />
      {[-0.4, 0, 0.4].map((x) => <Box key={x} position={[x, 6.1, 0.82]} size={[0.22, 0.6, 0.02]} color="#5a4a7a" />)}
      <mesh position={[0, 7.6, 0]}><coneGeometry args={[1.1, 2.4, 4]} /><meshStandardMaterial color="#6a9a8a" roughness={0.7} /></mesh>
      {[[-0.75, 6.75, -0.75], [0.75, 6.75, -0.75], [-0.75, 6.75, 0.75], [0.75, 6.75, 0.75]].map((p, i) => (
        <mesh key={i} position={p as V3}><coneGeometry args={[0.13, 0.5, 6]} /><meshStandardMaterial color="#c8a24a" /></mesh>
      ))}
      <mesh position={[0, 8.95, 0]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={1} /></mesh>
      <pointLight position={[0, 4.9, 2]} intensity={12} color="#ffe9a8" distance={9} />
    </group>
  );
}

function DoubleDecker() {
  return (
    <group scale={0.95}>
      <Box position={[0, 0.65, 0]} size={[2.8, 0.9, 1.05]} color="#e03a3a" rough={0.5} />
      <Box position={[0, 1.5, 0]} size={[2.7, 0.8, 1.0]} color="#e03a3a" rough={0.5} />
      <Box position={[0, 1.95, 0]} size={[2.75, 0.07, 1.05]} color="#b82c2c" />
      {[-1, -0.5, 0, 0.5, 1].map((x) => (
        <group key={x}>
          <Box position={[x, 1.5, 0.51]} size={[0.38, 0.4, 0.02]} color="#fff0c0" ei={1.1} emissive="#ffe9a8" />
          <Box position={[x, 1.5, -0.51]} size={[0.38, 0.4, 0.02]} color="#fff0c0" ei={1.1} emissive="#ffe9a8" />
          <Box position={[x, 0.75, 0.535]} size={[0.38, 0.35, 0.02]} color="#fff0c0" ei={0.9} emissive="#ffe9a8" />
        </group>
      ))}
      {[-0.7, 0.2, 0.9].map((x, i) => (
        <mesh key={i} position={[x, 1.45, 0.3]}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
      ))}
      {[-0.9, 0.9].map((x) => [-0.52, 0.52].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 0.2, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 0.12, 14]} /><meshStandardMaterial color="#2a2250" /></mesh>
      )))}
      <mesh position={[1.4, 0.55, 0]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color="#fff6c8" emissive="#fff6c8" emissiveIntensity={1.5} /></mesh>
    </group>
  );
}

const BRICKS = ['#c4705a', '#d98f6a', '#b8604d', '#e3b08d', '#c98a6a', '#b86a55'];
export function LondonScene() {
  return (
    <group>
      <Cobbles color="#4a4478" z={-0.5} />
      {/* pavement */}
      <Box position={[0, 0.06, -3.4]} size={[22, 0.12, 1.6]} color="#7a73a8" />
      {/* terraced houses */}
      {Array.from({ length: 7 }, (_, i) => {
        const x = -8.4 + i * 2.1;
        const h = 2.6 + (i % 3) * 0.5;
        const c = BRICKS[i % BRICKS.length];
        if (Math.abs(x - 4.6) < 1.6) return null;
        return (
          <group key={i} position={[x, 0, -4.8]}>
            <Box position={[0, h / 2, 0]} size={[2.0, h, 1.6]} color={c} />
            <Gable position={[0, h + 0.4, 0]} w={2.1} h={0.8} d={1.7} color="#4a4570" />
            <Box position={[0.6, h + 0.5, -0.2]} size={[0.26, 0.7, 0.26]} color="#a8553f" />
            <Box position={[0, 0.55, 0.82]} size={[0.5, 1.0, 0.05]} color={['#2fbf8f', '#7c4dff', '#ff7bb8'][i % 3]} />
            <Windows position={[0, 1.9, 0.82]} cols={2} rows={Math.max(1, Math.floor((h - 1.4) / 0.9))} gapX={0.9} gapY={0.9} w={0.4} h={0.55} seed={i + 3} litChance={0.9} />
            <Box position={[0, 0.07, 1.1]} size={[0.9, 0.14, 0.6]} color="#d9d2f0" />
            <Pumpkin position={[0.45, 0.28, 1.15]} scale={0.26} face={['smile', 'grin', 'happy-eyes'][i % 3]} />
          </group>
        );
      })}
      <ClockTower position={[4.8, 0, -5]} />
      <Box position={[4.8, 1.4, -5]} size={[3.4, 2.8, 2.2]} color="#d3c19a" />
      <Gable position={[4.8, 3.3, -5]} w={3.5} h={1.0} d={2.3} color="#4a4570" />
      <Windows position={[3.9, 1.4, -3.88]} cols={3} rows={2} gapX={0.8} gapY={1} w={0.38} h={0.6} seed={21} />

      {/* street lamps */}
      {[-6.5, -3, 0.5, 4, 7.5].map((x, i) => <StreetLamp key={i} position={[x, 0, -2.6]} scale={1.1} />)}
      {/* red bus */}
      <Mover z={-1.5} from={-12} to={12} speed={0.55}><DoubleDecker /></Mover>
      {/* autumn trees at the edges */}
      <MagicTree position={[-9.5, 0, -2.4]} scale={1.5} leaf="#e0702a" glow={0.12} />
      <MagicTree position={[9.5, 0, -2]} scale={1.4} leaf="#ffb300" glow={0.12} />
      <FallingLeaves count={34} area={16} height={7} colors={['#ff8a1f', '#e0702a', '#ffb300', '#c24a3a']} seed={5} />
      {/* misty glow */}
      <mesh position={[0, 0.6, -2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[24, 6]} />
        <meshBasicMaterial color="#b9a4ff" transparent opacity={0.07} depthWrite={false} />
      </mesh>
    </group>
  );
}
