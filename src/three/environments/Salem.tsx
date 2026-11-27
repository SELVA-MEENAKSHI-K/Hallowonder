import { Box, FlagLine, Gable, Windows, type V3 } from './parts';
import { Bob } from '../common';
import { FallingLeaves, MagicTree, Pumpkin, StreetLamp } from '../props';

function ColonialHouse({ position, color, h = 3, rotY = 0, seed = 1 }: { position: V3; color: string; h?: number; rotY?: number; seed?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <Box position={[0, h / 2, 0]} size={[2.4, h, 1.8]} color={color} />
      {/* clapboard lines */}
      {Array.from({ length: Math.floor(h / 0.35) }, (_, i) => <Box key={i} position={[0, 0.3 + i * 0.35, 0.91]} size={[2.4, 0.02, 0.01]} color="#6a4a4a" />)}
      <Gable position={[0, h + 0.7, 0]} w={2.6} h={1.4} d={2.0} color="#4a3f5a" />
      <Box position={[0.2, h + 0.95, 0]} size={[0.45, 1.1, 0.45]} color="#9a5a4a" />
      <Box position={[0, 0.6, 0.92]} size={[0.5, 1.2, 0.05]} color="#2a2250" />
      <Box position={[0, 0.65, 0.95]} size={[0.62, 1.3, 0.02]} color="#ffffff" />
      <Windows position={[0, 1.9, 0.93]} cols={3} rows={Math.max(1, Math.floor((h - 1.5) / 0.9))} gapX={0.75} gapY={0.9} w={0.34} h={0.55} seed={seed} litChance={0.95} />
      {[-1, 1].map((s) => Array.from({ length: Math.max(1, Math.floor((h - 1.5) / 0.9)) }, (_, r) => (
        <Box key={`${s}${r}`} position={[s * 1.0, 1.9 + r * 0.9, 0.95]} size={[0.14, 0.58, 0.02]} color="#2a2250" />
      )))}
    </group>
  );
}

function Church({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <Box position={[0, 1.6, 0]} size={[2.8, 3.2, 2.4]} color="#f4f0e6" />
      <Gable position={[0, 3.7, 0]} w={3.0} h={1.4} d={2.6} color="#4a3f5a" />
      <Box position={[0, 4.6, 1.5]} size={[1.2, 2.6, 1.2]} color="#f4f0e6" />
      <mesh position={[0, 7.0, 1.5]}><coneGeometry args={[0.8, 2.6, 4]} /><meshStandardMaterial color="#e8e2d6" /></mesh>
      <mesh position={[0, 8.45, 1.5]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={1} /></mesh>
      <Box position={[0, 5.3, 2.12]} size={[0.4, 0.7, 0.04]} color="#ffe58a" emissive="#ffe58a" ei={1.2} />
      <Box position={[0, 0.6, 1.22]} size={[0.8, 1.2, 0.05]} color="#7a3a3a" />
    </group>
  );
}

function Ship({ position }: { position: V3 }) {
  return (
    <Bob position={position} amp={0.08} speed={0.6} sway={0.03}>
      <mesh position={[0, 0.2, 0]}><boxGeometry args={[3.2, 0.5, 0.9]} /><meshStandardMaterial color="#6a4a3a" roughness={1} /></mesh>
      {[-0.9, 0.2, 1.1].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <mesh position={[0, 1.4, 0]}><cylinderGeometry args={[0.04, 0.05, 2.6, 6]} /><meshStandardMaterial color="#4a3a2a" /></mesh>
          <mesh position={[0.02, 1.6, 0.08]}><planeGeometry args={[0.8, 1.4]} /><meshStandardMaterial color="#f4ecd8" side={2} /></mesh>
        </group>
      ))}
    </Bob>
  );
}

/** A quiet, low-key memorial garden. Respectful, calm, no effects. */
function MemorialGarden({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <Box position={[0, 0.2, -0.9]} size={[4.2, 0.4, 0.22]} color="#8a859c" />
      <Box position={[-2.0, 0.2, 0]} size={[0.22, 0.4, 1.9]} color="#8a859c" />
      <Box position={[2.0, 0.2, 0]} size={[0.22, 0.4, 1.9]} color="#8a859c" />
      {Array.from({ length: 6 }, (_, i) => <Box key={i} position={[-1.5 + i * 0.6, 0.18, -0.55]} size={[0.5, 0.16, 0.36]} color="#b8b4cc" />)}
      <mesh position={[0, 0.1, 0.2]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.6, 24]} /><meshStandardMaterial color="#5f7a5a" roughness={1} /></mesh>
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 0.55, 0.3]}><sphereGeometry args={[0.1, 10, 8]} /><meshStandardMaterial color="#fff6e0" emissive="#fff0c0" emissiveIntensity={1.1} /></mesh>
      ))}
    </group>
  );
}

export function SalemScene() {
  const colors = ['#c98b6b', '#e0c28a', '#8aa8c9', '#b87a6a', '#d9a65a', '#9aa8b8'];
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}><planeGeometry args={[30, 14]} /><meshStandardMaterial color="#7a5a52" roughness={1} /></mesh>
      {Array.from({ length: 10 }, (_, i) => Array.from({ length: 6 }, (_, j) => (
        <mesh key={`${i}-${j}`} rotation={[-Math.PI / 2, 0, 0]} position={[-9 + i * 1.9 + (j % 2) * 0.6, 0.01, 2.4 - j * 1.5]}><planeGeometry args={[1.6, 0.6]} /><meshStandardMaterial color={['#8a6258', '#7a5248', '#946a5e'][(i + j) % 3]} roughness={1} /></mesh>
      )))}
      {Array.from({ length: 6 }, (_, i) => {
        const x = -9 + i * 2.8;
        if (x > 2.6 && x < 7.5) return null;
        return <ColonialHouse key={i} position={[x, 0, -5]} color={colors[i % colors.length]} h={2.6 + (i % 3) * 0.55} seed={i + 1} rotY={0} />;
      })}
      <Church position={[6.2, 0, -5.4]} />
      {[-6.5, -2.5, 1.5, 5, 8.5].map((x, i) => <StreetLamp key={i} position={[x, 0, -2.2]} color="#ffd9a8" />)}
      {/* bunting between houses */}
      <FlagLine from={[-8, 3.9, -3]} to={[-1, 3.9, -3]} count={16} sag={0.5} colors={['#ff8a1f', '#e24a4a', '#ffd24a', '#7c4dff']} size={[0.26, 0.34]} seed={3} />
      <FlagLine from={[-1, 3.9, -3]} to={[4.5, 3.9, -3]} count={13} sag={0.5} colors={['#ffd24a', '#ff8a1f', '#2fbf8f', '#e24a4a']} size={[0.26, 0.34]} seed={4} />
      {/* picket fence */}
      {Array.from({ length: 14 }, (_, i) => <Box key={i} position={[-8.4 + i * 0.36, 0.3, -3.6]} size={[0.1, 0.6, 0.06]} color="#ffffff" />)}
      <Box position={[-6, 0.4, -3.6]} size={[5.2, 0.06, 0.05]} color="#ffffff" />
      {/* pumpkins on stoops */}
      {[[-7.3, -3.9], [-4.3, -3.9], [-1.5, -3.9], [1.3, -3.9], [3.3, -3.3]].map((p, i) => <Pumpkin key={i} position={[p[0], 0.28, p[1]]} scale={0.34 + (i % 2) * 0.1} face={['smile', 'grin', 'happy-eyes', 'silly', 'star-eyes'][i]} />)}
      <MemorialGarden position={[3.4, 0, -0.4]} />
      {/* maples */}
      {[[-9.5, 0, -2], [9.5, 0, -2.5], [-3.8, 0, -3], [8, 0, -1]].map((p, i) => <MagicTree key={i} position={p as V3} scale={1.5} leaf={['#e24a2a', '#ff8a1f', '#d9702a', '#c9302a'][i]} glow={0.1} />)}
      {/* harbour */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -15]}><planeGeometry args={[40, 12]} /><meshStandardMaterial color="#3a6a8a" roughness={0.4} metalness={0.2} /></mesh>
      <Ship position={[-5, 0.1, -13]} />
      <Ship position={[7, 0.1, -16]} />
      <FallingLeaves count={32} area={16} height={7} colors={['#e24a2a', '#ff8a1f', '#d9702a', '#ffb300']} seed={12} />
    </group>
  );
}
