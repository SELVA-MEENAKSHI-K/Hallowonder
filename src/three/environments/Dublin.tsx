import { Sparkles } from '@react-three/drei';
import { Box, Flame, Gable, Hill, type V3 } from './parts';
import { FallingLeaves, MagicTree } from '../props';
import { Bob } from '../common';

function TurnipLantern({ position, scale = 1, phase = 0 }: { position: V3; scale?: number; phase?: number }) {
  return (
    <Bob position={position} amp={0.05} speed={1.1} phase={phase} scale={scale}>
      <mesh scale={[1, 0.85, 1]}><sphereGeometry args={[0.28, 14, 12]} /><meshStandardMaterial color="#e9f4c0" emissive="#d8f58a" emissiveIntensity={0.9} roughness={0.7} /></mesh>
      <mesh position={[0, -0.28, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.16, 0.26, 10]} /><meshStandardMaterial color="#e9f4c0" emissive="#d8f58a" emissiveIntensity={0.6} /></mesh>
      <mesh position={[0, 0.3, 0]}><coneGeometry args={[0.12, 0.2, 6]} /><meshStandardMaterial color="#8fcf6a" /></mesh>
      {[-0.1, 0.1].map((x) => <mesh key={x} position={[x, 0.04, 0.24]} scale={[1, 1.2, 0.4]}><sphereGeometry args={[0.04, 8, 6]} /><meshStandardMaterial color="#fff6a8" emissive="#ffe07a" emissiveIntensity={2.2} /></mesh>)}
      <mesh position={[0, -0.08, 0.25]} rotation={[0, 0, Math.PI]} scale={[1, 1, 0.4]}><torusGeometry args={[0.08, 0.02, 6, 12, Math.PI]} /><meshStandardMaterial color="#fff6a8" emissive="#ffe07a" emissiveIntensity={2.2} /></mesh>
      <mesh scale={2.5}><sphereGeometry args={[0.28, 10, 8]} /><meshBasicMaterial color="#d8f58a" transparent opacity={0.08} depthWrite={false} /></mesh>
    </Bob>
  );
}

function Cottage({ position, rotY = 0 }: { position: V3; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <Box position={[0, 0.55, 0]} size={[2.2, 1.1, 1.5]} color="#f4efe2" />
      <Gable position={[0, 1.55, 0]} w={2.7} h={1.05} d={1.9} color="#c9a45a" />
      <Box position={[0.7, 1.9, -0.2]} size={[0.28, 0.7, 0.28]} color="#8a7a6a" />
      <Box position={[0, 0.4, 0.76]} size={[0.4, 0.8, 0.05]} color="#2f8f6a" />
      {[-0.7, 0.7].map((x) => <Box key={x} position={[x, 0.65, 0.76]} size={[0.32, 0.32, 0.05]} color="#ffe58a" emissive="#ffe58a" ei={1.3} />)}
    </group>
  );
}

function RoundTower({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 2.4, 0]}><cylinderGeometry args={[0.55, 0.75, 4.8, 16]} /><meshStandardMaterial color="#b3b0c6" roughness={1} /></mesh>
      <mesh position={[0, 5.4, 0]}><coneGeometry args={[0.62, 1.4, 16]} /><meshStandardMaterial color="#8a86a8" roughness={1} /></mesh>
      <Box position={[0, 0.5, 0.74]} size={[0.3, 0.7, 0.05]} color="#3a3456" />
      {[3.4, 4.3].map((y) => <Box key={y} position={[0, y, 0.55]} size={[0.16, 0.3, 0.05]} color="#ffe58a" emissive="#ffe58a" ei={0.8} />)}
    </group>
  );
}

function Bonfire({ position }: { position: V3 }) {
  return (
    <group position={position}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.26) * 0.25, 0.12, Math.sin(i * 1.26) * 0.25]} rotation={[Math.PI / 2 - 0.5, 0, i * 1.26]}><cylinderGeometry args={[0.05, 0.06, 0.8, 6]} /><meshStandardMaterial color="#5a3a1a" /></mesh>
      ))}
      <Flame position={[0, 0.2, 0]} scale={3} />
      <Flame position={[0.15, 0.15, 0.1]} scale={2} color="#ff8a3a" />
      <Sparkles count={24} scale={[1.2, 3, 1.2]} position={[0, 1.4, 0]} size={4} speed={0.5} color="#ffb347" />
      <pointLight position={[0, 1, 0]} intensity={14} color="#ff9a4a" distance={10} />
    </group>
  );
}

export function DublinScene() {
  const path: V3[] = [[-0.5, 0.75, 3.2], [-1.4, 0.8, 1.9], [0.9, 0.8, 0.8], [-0.6, 0.85, -0.5], [1.4, 0.9, -1.6], [0.1, 0.95, -2.8], [-1.1, 1.0, -3.8]];
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]}><circleGeometry args={[16, 40]} /><meshStandardMaterial color="#4f9d5a" roughness={1} /></mesh>
      <Hill position={[-7, 0, -8]} scale={[7, 2.6, 5]} color="#5aa863" />
      <Hill position={[6, 0, -9]} scale={[8, 3.2, 5]} color="#4a9657" />
      <Hill position={[0, 0, -13]} scale={[12, 3.8, 5]} color="#3f8a52" />
      {/* winding path */}
      {Array.from({ length: 14 }, (_, i) => {
        const t = i / 13;
        return <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[Math.sin(t * 5.4) * 1.1 - 0.2, 0.01, 3.4 - t * 8]}><circleGeometry args={[0.55, 14]} /><meshStandardMaterial color="#d9c89a" roughness={1} /></mesh>;
      })}
      {/* stone walls */}
      {Array.from({ length: 12 }, (_, i) => (
        <Box key={i} position={[-8.5 + i * 0.7, 0.2 + (i % 2) * 0.04, -4.2 + Math.sin(i) * 0.1]} size={[0.62, 0.4 + (i % 3) * 0.05, 0.4]} color={['#8e8aa8', '#a29eb8', '#7a7694'][i % 3]} />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <Box key={i} position={[4.5 + i * 0.7, 0.2, -1.2 + i * 0.1]} size={[0.62, 0.4, 0.4]} color={['#8e8aa8', '#a29eb8'][i % 2]} />
      ))}
      <Cottage position={[-5.2, 0, -3.2]} rotY={0.4} />
      <Cottage position={[6.5, 0, -4.6]} rotY={-0.5} />
      <RoundTower position={[-8.5, 0, -7]} />
      <Bonfire position={[7.2, 0, -7]} />
      {path.map((p, i) => <TurnipLantern key={i} position={p} scale={1.1} phase={i} />)}
      {[[-6.6, 0, 0.5], [6.4, 0, 1.2], [-3.2, 0, -2.6], [2.6, 0, -3.8], [8.2, 0, -2]].map((p, i) => <MagicTree key={i} position={p as V3} scale={1.3} leaf={['#e0a030', '#d9702a', '#c9b030', '#e08a2a', '#b8a030'][i]} glow={0.08} />)}
      <FallingLeaves count={26} area={16} height={6} colors={['#e0a030', '#d9702a', '#c9b030']} seed={9} />
      <Sparkles count={50} scale={[18, 5, 12]} position={[0, 2.5, -1]} size={4} speed={0.3} color="#d8f58a" />
    </group>
  );
}
