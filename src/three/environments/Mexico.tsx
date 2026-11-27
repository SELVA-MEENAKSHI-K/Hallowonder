import { useMemo } from 'react';
import { FlagLine, Flame, Box, type V3 } from './parts';
import { FallingLeaves } from '../props';
import { seeded } from '@/lib/id';

const RAINBOW = ['#ff7bb8', '#ffd24a', '#2fd0b0', '#7c4dff', '#ff8a1f', '#4aa8ff'];

function AdobeHouse({ position, color, h = 2.6, w = 2.4 }: { position: V3; color: string; h?: number; w?: number }) {
  return (
    <group position={position}>
      <Box position={[0, h / 2, 0]} size={[w, h, 1.7]} color={color} />
      <Box position={[0, h + 0.08, 0]} size={[w + 0.15, 0.16, 1.85]} color="#fff4e0" />
      <Box position={[0, 0.65, 0.86]} size={[0.62, 1.3, 0.05]} color="#3a2a6c" />
      <mesh position={[0, 1.3, 0.87]}><circleGeometry args={[0.31, 16, 0, Math.PI]} /><meshStandardMaterial color="#3a2a6c" /></mesh>
      {[-0.8, 0.8].map((x) => <Box key={x} position={[x, 1.4, 0.86]} size={[0.4, 0.55, 0.05]} color="#ffe58a" emissive="#ffe58a" ei={1.2} />)}
      <Box position={[0, h - 0.3, 0.86]} size={[w - 0.2, 0.1, 0.03]} color="#ffffff" />
    </group>
  );
}

function Church({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <Box position={[0, 1.8, 0]} size={[3.6, 3.6, 2.2]} color="#fff0d8" />
      {[-1.3, 1.3].map((x) => (
        <group key={x} position={[x, 0, 0.3]}>
          <Box position={[0, 3.6, 0]} size={[0.95, 2.2, 0.95]} color="#fff0d8" />
          <mesh position={[0, 5.1, 0]}><sphereGeometry args={[0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#ff9b6a" /></mesh>
          <Box position={[0, 4.0, 0.49]} size={[0.3, 0.6, 0.03]} color="#3a2a6c" />
        </group>
      ))}
      <mesh position={[0, 3.9, 0]}><sphereGeometry args={[0.9, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#ffb35c" /></mesh>
      <Box position={[0, 0.8, 1.12]} size={[1.0, 1.6, 0.05]} color="#7a3a2a" />
    </group>
  );
}

function Candle({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.035, 0.04, 0.16, 8]} /><meshStandardMaterial color="#fff4d8" /></mesh>
      <Flame position={[0, 0.16, 0]} scale={0.7} />
    </group>
  );
}

function Ofrenda({ position }: { position: V3 }) {
  const marigolds = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: 34 }, (_, i) => {
      const a = (i / 33) * Math.PI;
      return { p: [Math.cos(a) * 1.15, 2.05 + Math.sin(a) * 0.95 + (r() - 0.5) * 0.08, 0.1 + (r() - 0.5) * 0.1] as V3, c: i % 3 === 0 ? '#ff8a1f' : '#ffb300' };
    });
  }, []);
  return (
    <group position={position}>
      {/* three-tier altar draped in colour */}
      <Box position={[0, 0.3, 0]} size={[2.6, 0.6, 1.2]} color="#7c4dff" />
      <Box position={[0, 0.9, -0.05]} size={[2.0, 0.6, 0.95]} color="#ff7bb8" />
      <Box position={[0, 1.45, -0.1]} size={[1.4, 0.5, 0.7]} color="#ffd24a" />
      <Box position={[0, 0.62, 0.62]} size={[2.65, 0.05, 0.02]} color="#ffffff" />
      {/* arch of marigolds */}
      {marigolds.map((m, i) => (
        <mesh key={i} position={m.p}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color={m.c} emissive={m.c} emissiveIntensity={0.5} /></mesh>
      ))}
      {/* memory frames (kept blank and glowing, like a warm light) */}
      {[-0.7, 0, 0.7].map((x, i) => (
        <group key={x} position={[x, 1.0 + (i === 1 ? 0.6 : 0), 0.46]}>
          <Box position={[0, 0.2, 0]} size={[0.5, 0.6, 0.04]} color="#c8a24a" />
          <Box position={[0, 0.2, 0.025]} size={[0.38, 0.48, 0.02]} color={['#ffd0f0', '#ffe9a8', '#d0e8ff'][i]} emissive={['#ffd0f0', '#ffe9a8', '#d0e8ff'][i]} ei={0.7} />
          <mesh position={[0, 0.2, 0.04]}><sphereGeometry args={[0.07, 10, 8]} /><meshStandardMaterial color="#ff5d9e" emissive="#ff5d9e" emissiveIntensity={0.6} /></mesh>
        </group>
      ))}
      {[-1.1, -0.55, 0.55, 1.1].map((x) => <Candle key={x} position={[x, 0.6, 0.45]} />)}
      {[-0.4, 0.4].map((x) => <Candle key={x} position={[x, 1.2, 0.3]} />)}
      {/* sweet bread */}
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} position={[x, 1.77, 0]} scale={[1, 0.55, 1]}><sphereGeometry args={[0.2, 12, 8]} /><meshStandardMaterial color="#e0a860" roughness={0.8} /></mesh>
      ))}
      {/* joyful floral sugar-art piece */}
      <group position={[0, 1.95, 0.05]}>
        <mesh><sphereGeometry args={[0.18, 16, 12]} /><meshStandardMaterial color="#fffaf0" /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.07, 0.03, 0.15]}><torusGeometry args={[0.035, 0.015, 6, 8]} /><meshStandardMaterial color={s > 0 ? '#ff5d9e' : '#4aa8ff'} emissive={s > 0 ? '#ff5d9e' : '#4aa8ff'} emissiveIntensity={0.5} /></mesh>)}
        <mesh position={[0, -0.05, 0.16]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.05, 0.01, 6, 10, Math.PI]} /><meshStandardMaterial color="#ff7bb8" /></mesh>
      </group>
      <pointLight position={[0, 1.4, 1.5]} intensity={14} color="#ffb060" distance={7} />
    </group>
  );
}

export function MexicoScene() {
  const petals = useMemo(() => {
    const r = seeded(21);
    return Array.from({ length: 46 }, (_, i) => {
      const t = i / 45;
      const x = -1.8 + Math.sin(t * 4.2) * 1.3 + t * 3.8 + (r() - 0.5) * 0.45;
      const z = 3.4 - t * 8 + (r() - 0.5) * 0.5;
      return { p: [x, 0.04, z] as V3, c: r() > 0.5 ? '#ff8a1f' : '#ffb300', s: 0.07 + r() * 0.05 };
    });
  }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}><planeGeometry args={[30, 14]} /><meshStandardMaterial color="#c97a3d" roughness={1} /></mesh>
      {Array.from({ length: 10 }, (_, i) => Array.from({ length: 5 }, (_, j) => (
        <mesh key={`${i}-${j}`} rotation={[-Math.PI / 2, 0, 0]} position={[-9 + i * 2, 0.01, 3 - j * 2]}><planeGeometry args={[1.85, 1.85]} /><meshStandardMaterial color={(i + j) % 2 ? '#c97a3d' : '#bd6c32'} roughness={1} /></mesh>
      )))}
      {[[-8.2, '#ff9bd8', 2.8], [-5.5, '#ffd24a', 2.4], [-2.8, '#2fd0b0', 3.0], [0.2, '#ff8a5c', 2.5], [8.6, '#7cd0ff', 2.7]].map(([x, c, h], i) => (
        <AdobeHouse key={i} position={[x as number, 0, -5.4 + (i % 2) * 0.3]} color={c as string} h={h as number} />
      ))}
      <Church position={[4.6, 0, -6.4]} />
      {/* papel picado lines across the plaza */}
      <FlagLine from={[-8, 4.1, -2.2]} to={[-0.5, 4.1, -2.4]} count={20} sag={0.4} colors={RAINBOW} size={[0.34, 0.26]} flutter={1.1} seed={1} />
      <FlagLine from={[-0.5, 4.1, -2.4]} to={[8, 4.2, -2.2]} count={20} sag={0.4} colors={[...RAINBOW].reverse()} size={[0.34, 0.26]} flutter={0.9} seed={2} />
      <FlagLine from={[-7, 3.5, 0.2]} to={[7, 3.6, 0.4]} count={28} sag={0.6} colors={RAINBOW} size={[0.34, 0.26]} flutter={1.2} seed={3} />
      {[[-8, -2.2], [8, -2.2], [-7, 0.2], [7, 0.4]].map((p, i) => (
        <mesh key={i} position={[p[0], 1.9, p[1]]}><cylinderGeometry args={[0.05, 0.06, 3.8 + (i > 1 ? -0.5 : 0.4), 6]} /><meshStandardMaterial color="#6a4a3a" /></mesh>
      ))}
      {/* marigold petal path */}
      {petals.map((p, i) => (
        <mesh key={i} position={p.p} scale={[1, 0.4, 1]}><sphereGeometry args={[p.s, 8, 6]} /><meshStandardMaterial color={p.c} emissive={p.c} emissiveIntensity={0.55} /></mesh>
      ))}
      <Ofrenda position={[3.0, 0, -2.6]} />
      {/* marigold pots */}
      {[[-3.2, 2.6], [-0.2, 3.2], [2.2, 3.0], [-4.6, 0.4]].map((p, i) => (
        <group key={i} position={[p[0], 0, p[1]]}>
          <mesh position={[0, 0.18, 0]}><cylinderGeometry args={[0.2, 0.15, 0.36, 10]} /><meshStandardMaterial color="#c9552a" /></mesh>
          {[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[Math.cos(k * 1.3) * 0.12, 0.45 + (k % 2) * 0.05, Math.sin(k * 1.3) * 0.12]}><sphereGeometry args={[0.09, 8, 6]} /><meshStandardMaterial color="#ffb300" emissive="#ff8a1f" emissiveIntensity={0.5} /></mesh>)}
        </group>
      ))}
      <FallingLeaves count={36} area={14} height={6} colors={['#ffb300', '#ff8a1f', '#ffd24a']} seed={31} />
    </group>
  );
}
