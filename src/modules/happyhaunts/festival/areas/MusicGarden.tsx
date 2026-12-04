import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Sparkles } from '@react-three/drei';
import { festivalAudio } from '@/services/audio/festivalEngine';
import { FestivalCreature, festivalMat, type FestivalMove } from '@/three/FestivalCreature';
import { motionScale } from '@/three/common';
import { Halo } from '../world/Effects';
import { LAYOUT } from '../layout';

/**
 * Music Garden: nine playable instruments around a lily pond, three glowing willow trees, five idle
 * creatures. Tap or press a keyboard letter (A-L) to play an instrument over the backing track; a gentle
 * self-playing phrase runs when idle. Ported from `happyhaunts-source/src/scenes/Garden.jsx`.
 */

// Pentatonic scale, so any tapping order sounds pleasant over the backing music.
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79];
const KEYS = 'asdfghjkl';
const COLORS = ['#ff5d8f', '#ff9a3d', '#ffe45c', '#8dff7a', '#4dffd0', '#58d6ff', '#7f9bff', '#b57bff', '#ff72e0'];

/** How keen the garden is "feeling": rises when an instrument is played, decays on its own. Drives the idle dancers. */
export const gardenExcitement = { v: 0 };

interface InstrumentDef {
  i: number;
  kind: 'bell' | 'drum' | 'crystal';
  x: number;
  z: number;
  m: number;
  color: string;
}

function placements(): InstrumentDef[] {
  const out: InstrumentDef[] = [];
  for (let i = 0; i < 9; i++) {
    const t = (i - 4) / 4;
    out.push({ i, kind: i % 3 === 1 ? 'drum' : i % 3 === 2 ? 'crystal' : 'bell', x: t * 10.5, z: -t * t * 6 + 4.2, m: SCALE[i], color: COLORS[i] });
  }
  return out;
}

function Instrument({ d, register, labelId }: { d: InstrumentDef; register: (i: number, fn: () => void) => () => void; labelId: string }) {
  const g = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.Mesh>(null);
  const hit = useRef(9);
  const hover = useRef(false);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: d.color, emissive: d.color, emissiveIntensity: 0.45, roughness: 0.3 }), [d.color]);

  const play = () => {
    hit.current = 0;
    gardenExcitement.v = Math.min(1, gardenExcitement.v + 0.35);
    festivalAudio.gardenNote(d.kind, d.m + 12);
    if (g.current) {
      const v = new THREE.Vector3();
      g.current.getWorldPosition(v);
      v.y += 3.4;
      for (let i = 0; i < 4; i++) festivalAudio.emitNote(v, d.color);
    }
  };
  useEffect(() => register(d.i, play), [d.i]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame(({ clock }, dt) => {
    hit.current += dt;
    const h = hit.current;
    const t = clock.elapsedTime;
    const k = festivalAudio.kick();
    const w = Math.exp(-h * 3.5);
    if (g.current) {
      g.current.rotation.z = Math.sin(h * 16) * w * 0.28 + Math.sin(t * 1.1 + d.i) * 0.035;
      g.current.scale.setScalar((1 + w * 0.22 + k * 0.025) * (hover.current ? 1.08 : 1));
    }
    m.emissiveIntensity = 0.38 + w * 2 + k * 0.2 + (hover.current ? 0.3 : 0);
    if (ring.current) {
      ring.current.scale.setScalar(1 + h * 5 * motionScale());
      (ring.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - h * 0.85);
    }
    if (light.current) (light.current.material as THREE.MeshBasicMaterial).opacity = 0.22 + w * 0.6;
  });

  return (
    <group position={[d.x, 0, d.z]}>
      <group
        ref={g}
        onClick={(e) => { if (e.delta > 8) return; e.stopPropagation(); play(); }}
        onPointerOver={(e) => { e.stopPropagation(); hover.current = true; document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { hover.current = false; document.body.style.cursor = ''; }}
      >
        {d.kind === 'bell' && (
          <>
            <mesh material={festivalMat('#2f9d6a', 0.3)}>
              <tubeGeometry args={[new THREE.CatmullRomCurve3([[0, 0, 0], [-0.25, 1.5, 0], [0, 2.8, 0], [0.55, 3.15, 0.1]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 24, 0.11, 8]} />
            </mesh>
            <mesh material={m} position={[0.6, 2.55, 0.1]} castShadow>
              <latheGeometry args={[[[0.95, -0.55], [0.72, -0.38], [0.62, 0.05], [0.45, 0.4], [0.2, 0.55], [0.01, 0.6]].map((p) => new THREE.Vector2(p[0], p[1])), 28]} />
            </mesh>
            <mesh material={festivalMat('#fff7c4', 2)} position={[0.6, 1.95, 0.1]}>
              <sphereGeometry args={[0.2, 14, 10]} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} material={festivalMat('#47c98a', 0.35)} position={[s * 0.55, 0.45, 0]} rotation={[0, 0, s * 0.6]} scale={[0.65, 0.1, 0.3]}>
                <sphereGeometry args={[1, 16, 10]} />
              </mesh>
            ))}
          </>
        )}
        {d.kind === 'drum' && (
          <>
            <mesh material={festivalMat('#f3e8ff', 0.25)} position={[0, 0.65, 0]}>
              <cylinderGeometry args={[0.42, 0.62, 1.3, 20]} />
            </mesh>
            <mesh material={m} position={[0, 1.2, 0]} scale={[1.25, 0.9, 1.25]} castShadow>
              <sphereGeometry args={[1, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
            <mesh material={m} position={[0, 1.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[1.25, 32]} />
            </mesh>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh key={i} material={festivalMat('#ffffff', 1)} position={[Math.cos(i * 1.256) * 0.75, 1.9, Math.sin(i * 1.256) * 0.75]} scale={[0.19, 0.09, 0.19]}>
                <sphereGeometry args={[1, 12, 8]} />
              </mesh>
            ))}
            {[-0.2, 0.2].map((x) => (
              <mesh key={x} material={festivalMat('#2a0f45')} position={[x, 0.82, 0.5]}>
                <torusGeometry args={[0.1, 0.03, 8, 14, Math.PI]} />
              </mesh>
            ))}
          </>
        )}
        {d.kind === 'crystal' && (
          <>
            {([[0, 1.5, 0, 0.62, 2.5, 0], [-0.65, 0.8, 0.2, 0.36, 1.4, 0.38], [0.68, 0.95, 0.1, 0.38, 1.6, -0.33]] as const).map(([x, y, z, r, h, tl], i) => (
              <mesh key={i} material={m} position={[x, y, z]} rotation={[0, i, tl]} scale={[r, h / 2, r]} castShadow>
                <octahedronGeometry args={[1]} />
              </mesh>
            ))}
            <mesh material={festivalMat('#4a3a80', 0.2)} position={[0, 0.2, 0]} scale={[1.1, 0.4, 1]}>
              <dodecahedronGeometry args={[1]} />
            </mesh>
          </>
        )}
        <mesh position={[0, 1.8, 0]} visible={false}>
          <cylinderGeometry args={[1.25, 1.25, 3.8, 8]} />
        </mesh>
      </group>
      <mesh ref={light} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <circleGeometry args={[1.7, 36]} />
        <meshBasicMaterial color={d.color} transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}>
        <ringGeometry args={[0.9, 1.05, 48]} />
        <meshBasicMaterial color={d.color} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* keyboard twin target: an invisible but real, labelled hit area is provided by the HUD's instrument button list (A5 accessibility) */}
      <group visible={false} userData={{ labelId }} />
    </group>
  );
}

function Willow({ x, z, color }: { x: number; z: number; color: string }) {
  const strands = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    strands.current.forEach((s, i) => {
      if (s) s.rotation.z = Math.sin(t * 1.4 + i) * (0.06 + gardenExcitement.v * 0.22) * motionScale();
    });
  });
  return (
    <group position={[x, 0, z]}>
      <mesh material={festivalMat('#4a2a6e', 0.2)} position={[0, 3, 0]}>
        <cylinderGeometry args={[0.35, 0.8, 6, 10]} />
      </mesh>
      {([[0, 6.9, 0, 2.2], [-1.8, 6.2, 0.3, 1.5], [1.8, 6.3, -0.2, 1.55], [0.3, 6.1, 1.8, 1.45], [-0.2, 6.2, -1.8, 1.4], [1, 7.6, 0.8, 1.2], [-1.1, 7.5, -0.5, 1.25]] as const).map(
        ([px, py, pz, r], i) => (
          <mesh key={'c' + i} material={festivalMat(color, 0.38 + (i % 3) * 0.06)} position={[px, py, pz]} scale={[r, r * 0.8, r]}>
            <icosahedronGeometry args={[1, 2]} />
          </mesh>
        ),
      )}
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * 6.283;
        const r = 2.7 - (i % 3) * 0.35;
        const len = 2 + (i % 4) * 0.6;
        return (
          <group key={i} ref={(el) => { strands.current[i] = el; }} position={[Math.cos(a) * r, 6, Math.sin(a) * r]}>
            <mesh material={festivalMat(color, 0.8)} position={[0, -len / 2, 0]}>
              <cylinderGeometry args={[0.025, 0.025, len, 5]} />
            </mesh>
            <mesh material={festivalMat('#fff3b0', 2.2)} position={[0, -len, 0]}>
              <octahedronGeometry args={[0.18]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export interface MusicGardenProps {
  active: boolean;
  /** Registers the 9 instrument play functions by key index (0-8), for the HUD's keyboard-twin buttons. */
  registerPlayers?: (players: (() => void)[]) => void;
}

export function MusicGarden({ active, registerPlayers }: MusicGardenProps) {
  const a = LAYOUT.garden;
  const players = useRef<Record<number, () => void>>({});
  const items = useMemo(placements, []);
  const next = useRef(2);
  const dancers = useRef<(THREE.Group | null)[]>([]);
  const register = (i: number, fn: () => void) => { players.current[i] = fn; return () => { delete players.current[i]; }; };

  useEffect(() => {
    if (!active) return;
    const k = (e: KeyboardEvent) => {
      const i = KEYS.indexOf(e.key.toLowerCase());
      if (i >= 0 && !e.repeat && !e.ctrlKey && !e.metaKey) players.current[i]?.();
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [active]);

  useEffect(() => {
    registerPlayers?.(items.map((d) => () => players.current[d.i]?.()));
  }, [items, registerPlayers]);

  useFrame((_, dt) => {
    gardenExcitement.v *= Math.exp(-dt * 0.45);
    if (!active) { next.current = 2; return; }
    const b = festivalAudio.beat();
    // the garden plays a gentle phrase by itself every other bar when nobody is tapping
    if (b >= next.current) {
      const bar = Math.floor(b / 4);
      if (bar % 2 === 1 && gardenExcitement.v < 0.3) {
        const e = gardenExcitement.v;
        players.current[[0, 3, 6, 2, 5, 8, 4, 7, 1][Math.floor(b + bar) % 9]]?.();
        gardenExcitement.v = e + 0.07;
      }
      next.current = Math.floor(b) + 1;
    }
    dancers.current.forEach((g) => {
      if (g) { const target = 1 + gardenExcitement.v * 0.18; g.scale.setScalar(g.scale.x + (target - g.scale.x) * 0.1); }
    });
  });

  const mv = (): FestivalMove => (gardenExcitement.v > 0.6 ? 'cheer' : gardenExcitement.v > 0.25 ? 'wave' : 'sway');

  return (
    <group visible={active} position={a.pos} rotation={[0, a.rot, 0]}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[14, 64]} />
        <meshStandardMaterial color="#145c5a" emissive="#0a3b45" emissiveIntensity={0.5} roughness={0.8} />
      </mesh>
      {[5, 9.5, 13.8].map((r) => (
        <mesh key={r} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r, r + 0.12, 96]} />
          <meshBasicMaterial color="#6dffc0" transparent opacity={0.45} />
        </mesh>
      ))}
      {items.map((d) => (
        <Instrument key={d.i} d={d} register={register} labelId={`garden-instrument-${d.i}`} />
      ))}
      <Willow x={-9.5} z={-8} color="#2fd9c3" />
      <Willow x={9.5} z={-8} color="#c45cff" />
      <Willow x={0} z={-12} color="#ff6fb5" />
      {([['sprout', -4, -2.6, undefined], ['ghost', -1.3, -4, '#d9fff2'], ['puff', 1.5, -4, '#ffe05c'], ['cat', 4.2, -2.6, undefined], ['pumpkin', 0, -0.8, undefined]] as const).map(
        ([t, x, z, c], i) => (
          <group key={i} position={[x, 0, z]} ref={(el) => { dancers.current[i] = el; }}>
            <FestivalCreature type={t} color={c} seed={i} rotation={-x * 0.06} move={mv} sync={false} />
          </group>
        ),
      )}
      <Sparkles count={90} scale={[24, 6, 20]} position={[0, 3, 0]} size={8} speed={0.7} color="#a8fff0" />
      <Halo color="#3dffc0" position={[0, 3, -13]} size={26} opacity={0.25} beat={0.1} />
      <pointLight position={[0, 6, 4]} color="#8affd8" intensity={60} distance={24} />
    </group>
  );
}
