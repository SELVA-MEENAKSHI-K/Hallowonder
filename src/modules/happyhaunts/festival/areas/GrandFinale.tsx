import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { festivalAudio } from '@/services/audio/festivalEngine';
import { FestivalCreature, festivalMat, type FestivalMove, type FestivalSpecies } from '@/three/FestivalCreature';
import { Beam, Halo, burstFirework, randFireworkColor } from '../world/Effects';
import { JackPumpkin, Bulbs, catenary } from '../world/Props';
import { useFestivalStore } from '../store';
import { FINALE_BARS } from '../FestivalCameraDirector';

/**
 * Grand Finale: three rings of every creature type (26 performers) gathered around a huge jack-o'-lantern.
 * Bars 0-4 the crew arrives; 4-12 a circle dance; 12-16 big jumps; 16+ a hand-holding friendship circle
 * with fireworks (including one heart-shaped burst) and the ending card. "Celebrate again" resets via the
 * module store's `run` counter. Ported from `happyhaunts-source/src/scenes/Finale.jsx`.
 */

const TYPES: FestivalSpecies[] = ['pumpkin', 'ghost', 'cat', 'sprout', 'puff', 'mummy', 'bat'];
const TINTS: Record<FestivalSpecies, (string | undefined)[]> = {
  pumpkin: [undefined, '#ffc53d'],
  ghost: [undefined, '#c9fff0', '#ffd6f2'],
  cat: [undefined, '#8a3f82'],
  sprout: [undefined, '#b6ea4d'],
  puff: [undefined, '#6fd2ff', '#ffb04d'],
  mummy: [undefined],
  bat: [undefined, '#ff6f9f'],
};

interface CrewMember {
  ring: 0 | 1 | 2;
  n: number;
  r: number;
  s: number;
  a: number;
  i: number;
  type: FestivalSpecies;
  color: string | undefined;
  from: number;
  delay: number;
}

export function GrandFinale() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const next = useRef(0);
  const heart = useRef(0);
  const spin = useRef(0);
  const links = useRef<THREE.Group>(null);
  const run = useFestivalStore((s) => s.run);
  const ended = useFestivalStore((s) => s.ended);
  const setEnded = useFestivalStore((s) => s.setEnded);

  const crew = useMemo<CrewMember[]>(() => {
    const groups: { ring: 0 | 1 | 2; n: number; r: number; s: number }[] = [
      { ring: 0, n: 3, r: 2.2, s: 1.45 },
      { ring: 1, n: 9, r: 6.2, s: 1.1 },
      { ring: 2, n: 14, r: 10.4, s: 0.95 },
    ];
    const out = groups.flatMap((g) => Array.from({ length: g.n }, (_, i) => ({ ...g, a: (i / g.n) * 6.283 + g.ring * 0.2, i: 0 })));
    return out.map((c, i) => {
      const type: FestivalSpecies = c.ring === 0 ? (['pumpkin', 'ghost', 'cat'] as const)[i] : TYPES[i % 7];
      const tints = TINTS[type];
      return { ...c, i, type, color: tints[i % tints.length], from: c.a + (i % 2 ? 0.7 : -0.7), delay: (i % 9) * 0.5 };
    });
  }, [run]); // eslint-disable-line react-hooks/exhaustive-deps

  const hands = useMemo<[number, number, number][]>(
    () => Array.from({ length: 150 }, (_, i) => { const a = (i / 150) * 6.283; return [Math.cos(a) * 10.4, 1.15 + Math.sin(a * 14 * 2) * 0.12, Math.sin(a) * 10.4]; }),
    [],
  );

  useFrame((_, dt) => {
    const b = festivalAudio.beat();
    const bar = b / 4;
    if (next.current - b > 8) { next.current = 0; heart.current = 0; spin.current = 0; }
    const speed = bar < FINALE_BARS.dance ? 0 : bar < FINALE_BARS.circle ? 0.28 : 0.14;
    spin.current += dt * speed;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const c = crew[i];
      if (!c) return;
      const p = Math.min(1, Math.max(0, (b - c.delay) / 12));
      const e = 1 - Math.pow(1 - p, 3);
      const dir = c.ring === 2 && bar >= FINALE_BARS.circle ? 1 : c.ring % 2 ? -1 : 1;
      const a = c.from + (c.a - c.from) * e + spin.current * dir;
      const r = c.r + (1 - e) * 20;
      g.position.set(Math.cos(a) * r, Math.abs(Math.sin(b * Math.PI)) * (1 - e) * 1.6, Math.sin(a) * r);
      g.rotation.y = c.ring === 0 ? Math.atan2(Math.cos(a), Math.sin(a)) : c.ring === 2 && bar >= FINALE_BARS.circle ? Math.atan2(-Math.cos(a), -Math.sin(a)) : Math.atan2(Math.cos(a), Math.sin(a));
    });
    if (links.current) {
      links.current.visible = bar >= FINALE_BARS.circle;
      links.current.rotation.y = -spin.current;
    }
    if (b >= next.current) {
      const barI = Math.floor(bar);
      const burst = (n: number, hi = 0) => {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * 6.283;
          burstFirework([Math.cos(a) * (14 + Math.random() * 16), 14 + Math.random() * 14 + hi, Math.sin(a) * (14 + Math.random() * 16)], randFireworkColor(), Math.random() < 0.25 ? 'ring' : 'sphere', i === 0);
        }
      };
      if (barI >= 2 && barI < 12 && Math.floor(b) % 4 === 0) burst(1);
      if (barI >= 12 && barI < 16 && Math.floor(b) % 2 === 0) burst(3);
      if (barI >= 16 && Math.floor(b) % (barI < FINALE_BARS.end ? 2 : 4) === 0) burst(barI < FINALE_BARS.end ? 2 : 1, 4);
      if ((barI >= 18 && heart.current === 0) || (barI >= FINALE_BARS.end && heart.current === 1)) {
        heart.current++;
        burstFirework([0, 20, -22], '#ff4f9a', 'heart');
      }
      if (barI >= FINALE_BARS.end + 1 && !ended) setEnded(true);
      next.current = Math.floor(b) + 1;
    }
  });

  const move = (c: CrewMember) => (bar: number): FestivalMove => {
    if (bar < FINALE_BARS.dance) return bar < 2 ? 'bounce' : 'wave';
    if (bar < FINALE_BARS.jump) return (['bounce', 'clap', 'spin', 'point', 'shimmy', 'wave', 'cheer', 'spin'] as const)[(bar - 4 + (c.ring === 1 ? 1 : 0)) % 8];
    if (bar < FINALE_BARS.circle) return 'jump';
    return c.ring === 2 ? 'sway' : c.ring === 1 ? 'wave' : 'cheer';
  };

  return (
    <group key={run}>
      <mesh material={festivalMat('#3a1f74', 0.25, 0.3)} position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[12.6, 12.9, 0.12, 80]} />
      </mesh>
      {([3.8, 8.3, 12.5] as const).map((r, i) => (
        <mesh key={r} material={festivalMat((['#ffd34d', '#ff4fa8', '#58d6ff'] as const)[i], 1.2)} position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.07, 8, 110]} />
        </mesh>
      ))}
      <mesh material={festivalMat('#6d3bc0', 0.35)} position={[0, 0.5, 0]}>
        <cylinderGeometry args={[3.5, 3.7, 0.8, 48]} />
      </mesh>
      {crew.map((c, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }} position={[Math.cos(c.a) * 30, 0, Math.sin(c.a) * 30]}>
          <group position={[0, c.ring === 0 ? 0.9 : 0.12, 0]}>
            <FestivalCreature type={c.type} color={c.color} scale={c.s} seed={i} role={c.ring === 0 ? 'choir' : 'dancer'} part={c.ring === 0 ? i : 0} move={move(c)} sync={c.ring !== 1 || i % 2 === 0} />
          </group>
        </group>
      ))}
      <group ref={links}>
        <Bulbs points={hands} size={0.1} colors={['#ffe27a', '#ff8ac4', '#8fe4ff']} />
      </group>
      <JackPumpkin position={[0, 12, 0]} size={2.2} float={0.5} />
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * 6.283 + 0.3;
        return (
          <JackPumpkin key={i} position={[Math.cos(a) * 15.5, 5.5 + (i % 3), Math.sin(a) * 15.5]} size={0.8} face={i} phase={i} rotation={Math.atan2(-Math.cos(a), -Math.sin(a))} float={0.8} />
        );
      })}
      <Bulbs
        points={Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 6.283; return catenary([0, 10, 0], [Math.cos(a) * 15, 5, Math.sin(a) * 15], 16, 1); }).flat()}
        size={0.1}
      />
      {(['#ff4fa8', '#58d6ff', '#ffd34d', '#8dff9a'] as const).map((c, i) => {
        const a = (i / 4) * 6.283 + 0.78;
        return <Beam key={c} position={[Math.cos(a) * 14, 0.3, Math.sin(a) * 14]} color={c} length={32} width={2.4} phase={i * 1.7} swing={0.45} base={[Math.PI, 0]} />;
      })}
      <Halo color="#ff9a3d" position={[0, 12, 0]} size={16} opacity={0.45} beat={0.25} />
      <pointLight position={[0, 8, 0]} color="#ffb0e0" intensity={60} distance={34} />
    </group>
  );
}
