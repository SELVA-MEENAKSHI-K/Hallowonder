import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { festivalAudio } from '@/services/audio/festivalEngine';
import { FestivalCreature, festivalMat, type FestivalSpecies } from '@/three/FestivalCreature';
import { Beam, Halo } from '../world/Effects';
import { Bulbs, JackPumpkin } from '../world/Props';
import { LAYOUT } from '../layout';

/**
 * Singing Show: a moon-shell bandstand with a four-part choir, velvet curtains, and karaoke-style
 * lyric sync (the lyrics panel itself is DOM/HUD, driven by `festivalAudio.mouth`/`LYRICS`, not here).
 * Ported from `happyhaunts-source/src/scenes/SingingShow.jsx`.
 */

interface ChoirVoice {
  type: FestivalSpecies;
  part: number;
  x: number;
  z: number;
  c?: string;
  light: string;
}

export const CHOIR: ChoirVoice[] = [
  { type: 'pumpkin', part: 0, x: -1.5, z: 2, c: undefined, light: '#ffb347' },
  { type: 'ghost', part: 1, x: 1.7, z: 2, c: '#f1e8ff', light: '#b98cff' },
  { type: 'cat', part: 2, x: -4.8, z: 0.6, c: undefined, light: '#ff6fb5' },
  { type: 'sprout', part: 3, x: 4.9, z: 0.6, c: undefined, light: '#7dffb0' },
];

function Singer({ s }: { s: ChoirVoice }) {
  const spot = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (!spot.current) return;
    const on = (festivalAudio.mouth(s.part)?.open ?? 0) > 0.05;
    const mat = spot.current.material as THREE.MeshBasicMaterial;
    mat.opacity += ((on ? 0.75 : 0.07) - mat.opacity) * Math.min(1, dt * 7);
  });
  return (
    <group position={[s.x, 1.1, s.z]} rotation={[0, -s.x * 0.05, 0]}>
      <FestivalCreature type={s.type} color={s.c} role="singer" part={s.part} scale={1.35} seed={s.part} />
      <mesh ref={spot} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
        <circleGeometry args={[1.5, 36]} />
        <meshBasicMaterial color={s.light} transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh material={festivalMat('#d9c8ff', 0.3, 0.2)} position={[0.95, 0.75, 1.1]}>
        <cylinderGeometry args={[0.035, 0.035, 1.5, 8]} />
      </mesh>
      <mesh material={festivalMat('#ffd76a', 0.8, 0.2)} position={[0.95, 1.55, 1.1]}>
        <sphereGeometry args={[0.15, 16, 12]} />
      </mesh>
      <mesh material={festivalMat('#d9c8ff', 0.3)} position={[0.95, 0.04, 1.1]}>
        <cylinderGeometry args={[0.35, 0.4, 0.06, 20]} />
      </mesh>
    </group>
  );
}

export function SingingShow({ active }: { active: boolean }) {
  const a = LAYOUT.singing;
  const next = useRef(0);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!active) { next.current = 0; return; }
    const b = festivalAudio.beat();
    if (b >= next.current || next.current - b > 4) {
      next.current = Math.floor(b * 2 + 1) / 2;
      v.set(a.pos[0] + 7, 1 + Math.random() * 3, a.pos[2] + (Math.random() - 0.5) * 20);
      festivalAudio.emitNote(v);
    }
  });
  const rim = useMemo(() => Array.from({ length: 36 }, (_, i) => { const t = (Math.PI * i) / 35; return [Math.cos(t) * 9.9, 1 + Math.sin(t) * 9.9, -3.4] as [number, number, number]; }), []);

  return (
    <group visible={active} position={a.pos} rotation={[0, a.rot, 0]}>
      <mesh material={festivalMat('#1f3f8f', 0.2, 0.25)} position={[0, 0.55, 0]} receiveShadow>
        <cylinderGeometry args={[9.8, 10.2, 1.1, 56]} />
      </mesh>
      <mesh material={festivalMat('#58d6ff', 1.1)} position={[0, 1.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[9.7, 0.1, 8, 90]} />
      </mesh>
      {/* moon-shell bandstand */}
      {Array.from({ length: 11 }, (_, i) => {
        const t = (Math.PI * (i + 0.5)) / 11;
        return (
          <group key={i} position={[0, 1.1, -4.2]} rotation={[0, 0, t - Math.PI / 2]}>
            <mesh material={festivalMat((['#3a2d9e', '#6b3fc4'] as const)[i % 2], 0.35)} position={[0, 4.9, -0.1]} scale={[1.45, 5, 0.35]}>
              <sphereGeometry args={[1, 24, 18]} />
            </mesh>
            <mesh material={festivalMat('#ffd76a', 1.2)} position={[0, 9.9, 0.2]}>
              <octahedronGeometry args={[0.3]} />
            </mesh>
          </group>
        );
      })}
      <Bulbs points={rim} size={0.2} colors={['#fff2b0', '#8fe4ff', '#d3a8ff']} />
      <Halo color="#58a8ff" position={[0, 6, -5.5]} size={24} opacity={0.45} beat={0.08} />
      {/* velvet curtains */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 11, 0, -1.5]}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} material={festivalMat(i % 2 ? '#a3216e' : '#c42f80', 0.25)} position={[s * i * 0.55, 4.8 - i * 0.2, i * 0.12]}>
              <capsuleGeometry args={[0.46, 9 - i * 0.4, 6, 14]} />
            </mesh>
          ))}
          <JackPumpkin position={[0, 11, 0.4]} size={0.9} face={s > 0 ? 1 : 2} float={0.2} />
        </group>
      ))}
      {CHOIR.map((s) => (
        <Singer key={s.part} s={s} />
      ))}
      {CHOIR.map((s, i) => (
        <Beam key={'b' + i} position={[s.x * 1.5, 12, 1]} color={s.light} length={11} width={1.6} phase={i} swing={0.12} base={[0, -s.x * 0.06]} />
      ))}
      {/* little backing choir and conductor */}
      {([['ghost', -7.2, -1.6, '#bff3ff'], ['puff', -2.8, -2.4, '#ffb84d'], ['mummy', 0.2, -2.8, undefined], ['bat', 3.2, -2.4, undefined], ['puff', 7.3, -1.6, '#8c7bff']] as const).map(
        ([t, x, z, c], i) => (
          <FestivalCreature key={i} type={t} color={c} role="choir" part={i % 2} position={[x, 1.1, z]} rotation={-x * 0.04} scale={0.95} seed={i} move="sway" sync={false} />
        ),
      )}
      <group position={[0, 0, 11.4]}>
        <FestivalCreature type="bat" color="#5d7bff" rotation={Math.PI} scale={0.8} move="wave" />
      </group>
      {([['pumpkin', -7, 11], ['cat', -3.8, 12.4], ['sprout', 3.9, 12.3], ['ghost', 7.2, 11]] as const).map(([t, x, z], i) => (
        <FestivalCreature key={'a' + i} type={t} position={[x, 0, z]} rotation={Math.PI - x * 0.05} scale={0.85} seed={i} move="sway" sync={false} />
      ))}
      <pointLight position={[0, 7, 6]} color="#9fd4ff" intensity={80} distance={28} />
    </group>
  );
}
