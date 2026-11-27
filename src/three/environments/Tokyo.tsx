import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Box, Mover, Windows, type V3 } from './parts';
import { Bob, motionScale } from '../common';
import { MagicTree } from '../props';

function Tower({ position, size, color, seed, sign }: { position: V3; size: V3; color: string; seed: number; sign?: { color: string; shape: 'ring' | 'bar' | 'star'; y: number } }) {
  const [w, h, d] = size;
  const cols = Math.max(2, Math.floor(w / 0.45));
  const rows = Math.floor(h / 0.7);
  return (
    <group position={position}>
      <Box position={[0, h / 2, 0]} size={[w, h, d]} color={color} />
      <Windows position={[0, 0.7, d / 2 + 0.01]} cols={cols} rows={rows} gapX={0.45} gapY={0.7} w={0.26} h={0.36} seed={seed} litChance={0.75} />
      {sign && (
        <group position={[0, sign.y, d / 2 + 0.06]}>
          {sign.shape === 'ring' && <mesh><torusGeometry args={[0.38, 0.07, 8, 24]} /><meshStandardMaterial color={sign.color} emissive={sign.color} emissiveIntensity={1.6} /></mesh>}
          {sign.shape === 'bar' && <Box position={[0, 0, 0]} size={[Math.min(w * 0.7, 1.6), 0.3, 0.06]} color={sign.color} emissive={sign.color} ei={1.6} />}
          {sign.shape === 'star' && <mesh rotation={[0, 0, 0.3]}><octahedronGeometry args={[0.38, 0]} /><meshStandardMaterial color={sign.color} emissive={sign.color} emissiveIntensity={1.6} /></mesh>}
        </group>
      )}
    </group>
  );
}

function LanternString({ y, z, from = -8, to = 8, count = 14, seed = 0 }: { y: number; z: number; from?: number; to?: number; count?: number; seed?: number }) {
  const cols = ['#ff7bb8', '#ff5d6e', '#ffffff', '#ffb35c', '#7cd0ff'];
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const t = (i + 0.5) / count;
        const x = from + (to - from) * t;
        const sag = Math.sin(t * Math.PI) * 0.5;
        const c = cols[(i + seed) % cols.length];
        return (
          <Bob key={i} position={[x, y - sag - 0.25, z]} amp={0.03} speed={0.9} phase={i + seed} sway={0.05}>
            <mesh scale={[1, 1.15, 1]}><sphereGeometry args={[0.2, 12, 10]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.4} roughness={0.6} /></mesh>
            <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.08, 0.08, 0.05, 8]} /><meshStandardMaterial color="#2a2250" /></mesh>
            <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.05, 0.05, 0.05, 8]} /><meshStandardMaterial color="#2a2250" /></mesh>
          </Bob>
        );
      })}
    </group>
  );
}

function StageLights() {
  const a = useRef<THREE.MeshBasicMaterial>(null);
  const b = useRef<THREE.MeshBasicMaterial>(null);
  const col = useRef(new THREE.Color());
  useFrame(({ clock }) => {
    const m = motionScale();
    const h = (clock.elapsedTime * 0.04 * m) % 1;
    col.current.setHSL(0.78 + Math.sin(h * Math.PI * 2) * 0.12, 0.8, 0.65);
    a.current?.color.copy(col.current);
    b.current?.color.setHSL(0.55 + Math.sin(h * Math.PI * 2 + 1) * 0.1, 0.8, 0.65);
  });
  return (
    <>
      {[-1.4, 1.4].map((x, i) => (
        <mesh key={x} position={[x, 2.1, 0.2]} rotation={[0, 0, x > 0 ? 0.25 : -0.25]}>
          <coneGeometry args={[0.9, 3.4, 20, 1, true]} />
          <meshBasicMaterial ref={i ? b : a} transparent opacity={0.13} side={THREE.DoubleSide} depthWrite={false} color="#ff9bd8" />
        </mesh>
      ))}
    </>
  );
}

function Float() {
  return (
    <group>
      <Box position={[0, 0.5, 0]} size={[3.2, 0.7, 1.5]} color="#7c4dff" />
      <mesh position={[0, 1.1, 0]} rotation={[0, 0, 0]}><torusGeometry args={[1.2, 0.09, 8, 30, Math.PI]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={0.9} /></mesh>
      {['#ff7bb8', '#ffd24a', '#2fd0b0', '#4aa8ff'].map((c, i) => <mesh key={c} position={[-1.1 + i * 0.73, 1.2 + Math.sin((i / 3) * Math.PI) * 0.75 - 0.05, 0]}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.8} /></mesh>)}
      <mesh position={[0, 1.05, 0.2]} scale={[1, 0.9, 1]}><sphereGeometry args={[0.38, 14, 12]} /><meshStandardMaterial color="#ff8a1f" emissive="#ff8a1f" emissiveIntensity={0.3} /></mesh>
      {[-1.2, 1.2].map((x) => <mesh key={x} position={[x, 0.15, 0.7]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 0.1, 12]} /><meshStandardMaterial color="#2a2250" /></mesh>)}
    </group>
  );
}

export function TokyoScene() {
  const signs: ('ring' | 'bar' | 'star')[] = ['ring', 'bar', 'star'];
  const sc = ['#ff5dc8', '#4adeff', '#ffe14a', '#a07aff', '#5dffb0'];
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}><planeGeometry args={[34, 16]} /><meshStandardMaterial color="#3a3868" roughness={0.6} metalness={0.1} /></mesh>
      {/* crossing */}
      {Array.from({ length: 12 }, (_, i) => <Box key={i} position={[-6.6 + i * 1.2, 0.015, 2.4]} size={[0.7, 0.01, 2.2]} color="#f4f0ff" />)}
      {/* towers: back row */}
      {[[-9, 7.5, 2.6, '#2a2c78'], [-6.2, 9.5, 2.4, '#3b2f88'], [-3.4, 6.5, 2.6, '#26407e'], [-0.4, 8.5, 2.8, '#35307c'], [2.8, 10.5, 2.6, '#2a2c78'], [5.8, 7.2, 2.5, '#3b2f88'], [8.8, 9, 2.6, '#26407e']].map(([x, h, w, c], i) => (
        <Tower key={i} position={[x as number, 0, -6.4]} size={[w as number, h as number, 2.2]} color={c as string} seed={i + 1} sign={{ color: sc[i % sc.length], shape: signs[i % 3], y: Math.min((h as number) - 1.4, 4.8) }} />
      ))}
      {/* side towers */}
      {[[-11.5, 8], [-11.8, 6]].map(([x, h], i) => <Tower key={i} position={[x, 0, -1.8 - i * 3.2]} size={[2.4, h, 2.6]} color="#2f3382" seed={30 + i} />)}
      {[[11.5, 8.5], [11.8, 6.5]].map(([x, h], i) => <Tower key={i} position={[x, 0, -1.8 - i * 3.2]} size={[2.4, h, 2.6]} color="#38307f" seed={40 + i} />)}
      <LanternString y={4.6} z={-3.4} seed={0} />
      <LanternString y={4.0} z={-2.6} from={-7} to={7} count={12} seed={2} />
      <LanternString y={3.4} z={0.4} from={-9} to={9} count={16} seed={4} />
      {[[-9, 0.4], [9, 0.4], [-8, -3.4], [8, -3.4]].map((p, i) => (
        <mesh key={i} position={[p[0], 2.2, p[1]]}><cylinderGeometry args={[0.05, 0.06, 4.6 - (i > 1 ? 0 : 1.2), 6]} /><meshStandardMaterial color="#5a4a8a" /></mesh>
      ))}
      {/* ginkgo trees */}
      {[[-7.2, -3.4], [7.2, -3.2], [-4.2, -4], [4.5, -4.2]].map((p, i) => <MagicTree key={i} position={[p[0], 0, p[1]]} scale={1.15} leaf={['#ffd24a', '#ffc53a', '#ffdf6a', '#ffcc2a'][i]} kind="round" glow={0.25} />)}
      {/* costume stage */}
      <group position={[-3.2, 0, -1.2]}>
        <Box position={[0, 0.15, 0]} size={[3.2, 0.3, 1.8]} color="#5a4a9a" />
        <mesh position={[0, 1.7, -0.6]}><torusGeometry args={[1.5, 0.07, 8, 30, Math.PI]} /><meshStandardMaterial color="#ff7bb8" emissive="#ff7bb8" emissiveIntensity={1.2} /></mesh>
        <StageLights />
      </group>
      <Mover z={-2.2} from={-13} to={13} speed={0.4}><Float /></Mover>
      {/* balloons */}
      {[['#ff7bb8', 5.3], ['#ffd24a', 5.9], ['#4adeff', 5.1], ['#a07aff', 5.6]].map(([c, x], i) => (
        <Bob key={i} position={[(x as number) + (i - 1.5) * 0.4, 3.2 + (i % 2) * 0.4, 0.8]} amp={0.12} speed={0.8} phase={i}>
          <mesh><sphereGeometry args={[0.28, 12, 10]} /><meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={0.5} roughness={0.3} /></mesh>
          <mesh position={[0, -0.65, 0]}><cylinderGeometry args={[0.004, 0.004, 1, 4]} /><meshBasicMaterial color="#ffffff" /></mesh>
        </Bob>
      ))}
    </group>
  );
}
