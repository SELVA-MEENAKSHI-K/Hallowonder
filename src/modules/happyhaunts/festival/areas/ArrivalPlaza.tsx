import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { festivalAudio } from '@/services/audio/festivalEngine';
import { FestivalCreature, festivalMat } from '@/three/FestivalCreature';
import { Beam, Halo, burstFirework, randFireworkColor } from '../world/Effects';
import { Bulbs, catenary, lanternGeo, JackPumpkin } from '../world/Props';
import { LAYOUT } from '../layout';

/**
 * Festival (arrival plaza): the castle-backed main stage with a monster band (drummer, singer, two
 * guitarists, two extra creatures), an 8-strong dancing crowd, speaker towers, light beams and timed
 * fireworks. Tap-to-twirl on the band or crowd (`FestivalCreature`'s own click handler). Ported from
 * `happyhaunts-source/src/scenes/Festival.jsx`.
 */

function Speaker({ x }: { x: number }) {
  const cones = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const k = festivalAudio.kick();
    cones.current.forEach((c) => c?.scale.setScalar(1 + k * 0.22));
  });
  return (
    <group position={[x, 1.6, -1]}>
      <mesh material={festivalMat('#241548', 0.2)} position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[2.2, 5.6, 1.6]} />
      </mesh>
      {[-0.3, 1.4, 3].map((y, i) => (
        <group key={y} ref={(el) => { cones.current[i] = el; }} position={[0, y, 0.83]}>
          <mesh material={festivalMat('#ff8a2a', 1)}>
            <torusGeometry args={[0.66, 0.08, 8, 28]} />
          </mesh>
          <mesh material={festivalMat('#6a3fd0', 0.4)} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.56, 0.28, 28]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Drums() {
  const cym = useRef<THREE.Group>(null);
  useFrame(() => { if (cym.current) cym.current.rotation.z = Math.sin(festivalAudio.beat() * 20) * 0.14 * festivalAudio.kick(); });
  return (
    <group>
      <mesh material={festivalMat('#ff4fa8', 0.35)} position={[0, 0.75, 0.95]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.72, 0.72, 0.7, 28]} />
      </mesh>
      <mesh material={festivalMat('#fff0c2', 0.7)} position={[0, 0.75, 1.31]}>
        <circleGeometry args={[0.6, 28]} />
      </mesh>
      {[-1.15, 1.15].map((x) => (
        <group key={x} position={[x, 1.1, 0.7]}>
          <mesh material={festivalMat('#58d6ff', 0.35)}>
            <cylinderGeometry args={[0.42, 0.42, 0.45, 20]} />
          </mesh>
          <mesh material={festivalMat('#ffffff', 0.5)} position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.4, 0.4, 0.03, 20]} />
          </mesh>
        </group>
      ))}
      <group ref={cym} position={[1.7, 2, 0.4]}>
        <mesh material={festivalMat('#ffd34d', 0.7, 0.2)}>
          <cylinderGeometry args={[0.6, 0.65, 0.05, 28]} />
        </mesh>
      </group>
    </group>
  );
}

function Guitar() {
  return (
    <group position={[0.1, 0.8, 0.82]} rotation={[0, 0, -0.5]}>
      <mesh geometry={lanternGeo} material={festivalMat('#ff8a1f', 0.45)} scale={[0.45, 0.38, 0.14]} />
      <mesh material={festivalMat('#52317a')} position={[0.72, 0, 0]}>
        <boxGeometry args={[0.9, 0.11, 0.07]} />
      </mesh>
      <mesh material={festivalMat('#ffe27a', 1)} position={[1.2, 0, 0]}>
        <boxGeometry args={[0.22, 0.2, 0.08]} />
      </mesh>
    </group>
  );
}

export function ArrivalPlaza({ active }: { active: boolean }) {
  const a = LAYOUT.festival;
  const next = useRef(0);
  useFrame(() => {
    if (!active) { next.current = 0; return; }
    const b = festivalAudio.beat();
    if (b >= next.current) {
      const bar = Math.floor(b / 4);
      if (bar >= 2 && bar % 4 >= 2) {
        burstFirework([(Math.random() - 0.5) * 38, 19 + Math.random() * 12, -44 - Math.random() * 6], randFireworkColor(), Math.random() < 0.2 ? 'ring' : 'sphere');
      }
      next.current = Math.floor(b / 2) * 2 + 2;
    }
  });
  const arch: [number, number, number][] = Array.from({ length: 41 }, (_, i) => { const t = (Math.PI * i) / 40; return [Math.cos(t) * 11.3, 1.6 + Math.sin(t) * 10, -4.4]; });
  const inner: [number, number, number][] = Array.from({ length: 48 }, (_, i) => {
    const t = (Math.PI * 2 * i) / 48;
    return [Math.cos(t) * 11.9, 0.9, Math.sin(t) * 7.4] as [number, number, number];
  }).filter((p) => p[2] > -2);

  return (
    <group visible={active} position={a.pos} rotation={[0, a.rot, 0]}>
      <mesh material={festivalMat('#3b2078', 0.18, 0.35)} position={[0, 0.5, 0]} scale={[12, 1, 7.4]} receiveShadow>
        <cylinderGeometry args={[1, 1.04, 1, 56]} />
      </mesh>
      <mesh material={festivalMat('#ff9a2e', 0.9)} position={[0, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[11.9, 7.3, 1]}>
        <torusGeometry args={[1, 0.012, 8, 90]} />
      </mesh>
      <Bulbs points={inner} />
      <group position={[0, 1, 0]}>
        <mesh material={festivalMat('#7a3fd6', 0.35)} position={[0, 0.6, -4.6]}>
          <torusGeometry args={[11.3, 0.55, 14, 70, Math.PI]} />
        </mesh>
        <mesh material={festivalMat('#ff4fa8', 0.7)} position={[0, 0.6, -5]}>
          <torusGeometry args={[9.9, 0.2, 8, 70, Math.PI]} />
        </mesh>
      </group>
      <Bulbs points={arch} size={0.26} />
      <JackPumpkin position={[0, 13.7, -4.3]} size={1.7} float={0.12} />
      {([[-11.3, 2.6], [11.3, 2.6], [-9.6, 7.8], [9.6, 7.8], [-5.6, 11.3], [5.6, 11.3]] as const).map(([x, y], i) => (
        <JackPumpkin key={i} position={[x, y, -3.9]} size={0.72} face={i} phase={i * 1.7} float={0.18} />
      ))}
      {([[-15, 7, 3], [15, 8, 2], [-13, 12, -6], [13, 13, -6]] as const).map((p, i) => (
        <JackPumpkin key={'f' + i} position={[p[0], p[1], p[2]]} size={0.95} face={i + 1} phase={i * 2} float={0.7} />
      ))}
      <Speaker x={-9.2} />
      <Speaker x={9.2} />
      {(['#ff4fa8', '#58d6ff', '#ffd34d', '#8dff9a', '#b57bff', '#ff8a2a'] as const).map((c, i) => (
        <Beam key={c} position={[-8.5 + i * 3.4, 11.5 - Math.abs(i - 2.5) * 0.7, -3.6]} color={c} length={13} width={1.9} phase={i * 1.25} swing={0.55} base={[-0.35, 0]} />
      ))}
      {[-8, 8].map((x, i) => (
        <Beam key={'s' + x} position={[x, 1.5, -6]} color={i ? '#58d6ff' : '#ff4fa8'} length={30} width={2.6} phase={i * 3} swing={0.5} base={[Math.PI, 0]} />
      ))}
      <Halo color="#a45cff" position={[0, 5, -5.4]} size={22} opacity={0.4} beat={0.12} />
      <pointLight position={[0, 7, 3]} color="#ff8ad0" intensity={90} distance={30} />

      {/* the band */}
      <group position={[0, 1, 0]}>
        <mesh material={festivalMat('#52309c', 0.25)} position={[0, 0.45, -3.2]}>
          <cylinderGeometry args={[2.8, 3, 0.9, 36]} />
        </mesh>
        <FestivalCreature type="ghost" role="drummer" position={[0, 0.7, -3.6]} scale={1.15} shadow={false} />
        <group position={[0, 0.9, -3.4]}>
          <Drums />
        </group>
        <FestivalCreature type="pumpkin" role="singer" part={0} position={[0, 0, 2.8]} scale={1.45} />
        <group position={[-3.7, 0, 1.2]} rotation={[0, 0.25, 0]}>
          <FestivalCreature type="cat" role="player" scale={1.2} seed={1} />
          <group scale={1.2}>
            <Guitar />
          </group>
        </group>
        <group position={[3.7, 0, 1.2]} rotation={[0, -0.25, 0]}>
          <FestivalCreature type="sprout" role="player" scale={1.2} seed={2} />
          <group scale={1.2}>
            <Guitar />
          </group>
        </group>
        <FestivalCreature type="bat" position={[-6.5, 0.2, -0.4]} rotation={0.35} scale={1.1} seed={3} />
        <FestivalCreature type="puff" position={[6.5, 0, -0.4]} rotation={-0.35} scale={1.1} seed={4} />
      </group>
      {/* dancing crowd */}
      {([
        ['mummy', -7.5, 10.5, undefined],
        ['pumpkin', -4.4, 11.8, '#ffb52e'],
        ['ghost', -1.4, 10.8, '#c8fff0'],
        ['puff', 1.7, 12, '#7ad7ff'],
        ['cat', 4.7, 10.7, '#7c3f8f'],
        ['sprout', 7.7, 11.6, '#a7e84a'],
        ['ghost', -9.8, 8.4, '#ffd4f1'],
        ['bat', 10, 8.6, '#ff6f9f'],
      ] as const).map(([t, x, z, c], i) => (
        <FestivalCreature
          key={i}
          type={t}
          color={c}
          position={[x, 0, z]}
          rotation={Math.PI - x * 0.04}
          seed={i + 5}
          scale={0.95}
          move={(bar) => (['cheer', 'wave', 'jump', 'wave'] as const)[Math.floor(bar / 4) % 4]}
          sync={i % 3 !== 0}
        />
      ))}
    </group>
  );
}
