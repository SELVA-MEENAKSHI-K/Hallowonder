import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Html, OrbitControls, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { SkyDome } from '../Sky';
import { AmbientDrift, Bob } from '../common';
import { FlagLine, Mover } from '../environments/parts';
import { CharacterModel } from '../CharacterModel';
import { Cloud, Ground, Lantern, Pumpkin } from '../props';
import { CostumeFigure } from '../previews';
import { useQuality } from '../SceneCanvas';
import type { CostumeDesign, PumpkinDesign } from '../previews';
import type { Performance } from '@/content/festival';
import type { HauntCharacter, Species } from '@/types';

export interface FestivalTheme { sky: string; accent: string; light: string; flags: string[] }

interface Props {
  theme: FestivalTheme;
  decorations: Set<string>;
  lanterns: number;
  pumpkinStage: number;
  parade: boolean;
  performance: Performance | null;
  costumes: { name: string; design: CostumeDesign }[];
  pumpkins: { name: string; design: PumpkinDesign }[];
  friends: Pick<HauntCharacter, 'species' | 'color' | 'accent' | 'name' | 'costume' | 'accessory'>[];
  wishes: number;
  lights: boolean;
  selectedCostume: number | null;
  onCostume: (i: number) => void;
}

function Rig() {
  const { camera } = useThree();
  useEffect(() => { camera.position.set(0, 3.2, 11); }, [camera]);
  return null;
}

function Stage({ theme, performance, lights }: { theme: FestivalTheme; performance: Performance | null; lights: boolean }) {
  return (
    <group position={[0, 0, -4.2]}>
      <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[2.8, 3, 0.6, 28]} /><meshStandardMaterial color="#c9bdf2" roughness={0.9} /></mesh>
      <mesh position={[0, 3.2, -1.2]}><torusGeometry args={[2.7, 0.12, 10, 36, Math.PI]} /><meshStandardMaterial color={theme.accent} emissive={theme.accent} emissiveIntensity={lights ? 1.5 : 0.2} /></mesh>
      {[-2.7, 2.7].map((x) => <mesh key={x} position={[x, 1.6, -1.2]}><cylinderGeometry args={[0.1, 0.13, 3.2, 8]} /><meshStandardMaterial color="#a794e6" /></mesh>)}
      {lights && [-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, 2.4, 0]} rotation={[0, 0, x > 0 ? 0.3 : -0.3]}><coneGeometry args={[0.8, 3.4, 18, 1, true]} /><meshBasicMaterial color={theme.light} transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      ))}
      {performance && (
        <CharacterModel key={performance.id} species={performance.species as Species} color={{ ghost: '#ffffff', pumpkin: '#ff8a1f', cat: '#ffd9a8', cloud: '#ffffff', bat: '#b9a4ff', dragon: '#8fe3c0' }[performance.species]} accent={theme.accent} animation={performance.move} expression="excited" accessory="party-hat" costume="bowtie" position={[0, 0.6, 0]} scale={1.5} />
      )}
    </group>
  );
}

export function FestivalScene({ theme, decorations, lanterns, pumpkinStage, parade, performance, costumes, pumpkins, friends, wishes, lights, selectedCostume, onCostume }: Props) {
  const q = useQuality();
  const has = (id: string) => decorations.has(id);
  const giant = 0.7 + pumpkinStage * 0.42;
  return (
    <>
      <color attach="background" args={[theme.sky]} />
      <fog attach="fog" args={[theme.sky, 20, 55]} />
      <SkyDome top="#1c1450" mid={theme.sky} bottom={theme.light} />
      <AmbientDrift colorA={theme.light} colorB="#ffd9ec" base={1.0} range={0.12} />
      <directionalLight position={[-4, 8, 6]} intensity={1.0} color={theme.light} />
      <Stars radius={60} depth={25} count={Math.round(1500 * q.particles)} factor={4} fade speed={0.5} />
      <Sparkles count={Math.round(90 * q.particles)} scale={[18, 7, 12]} position={[0, 3, 0]} size={5} speed={0.3} color={theme.light} />
      <Rig />
      <Ground color="#ffcf9a" radius={14} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 1]}><ringGeometry args={[0, 4.5, 40]} /><meshStandardMaterial color={theme.accent} roughness={1} transparent opacity={0.35} /></mesh>
      <Stage theme={theme} performance={performance} lights={lights} />

      {/* lantern strings: one lantern per seasonal-activity tap */}
      {Array.from({ length: 12 }, (_, i) => {
        const t = (i + 0.5) / 12;
        const on = i < lanterns;
        return (
          <Bob key={i} position={[-7 + t * 14, 5.4 - Math.sin(t * Math.PI) * 0.9, -1.5]} amp={0.04} phase={i} sway={0.05}>
            <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.01, 0.01, 0.4, 4]} /><meshBasicMaterial color="#ffffff" /></mesh>
            <mesh scale={[1, 1.2, 1]}><sphereGeometry args={[0.26, 12, 10]} /><meshStandardMaterial color={on ? theme.flags[i % theme.flags.length] : '#8a7fb8'} emissive={on ? theme.flags[i % theme.flags.length] : '#2a1b5e'} emissiveIntensity={on ? 1.6 : 0.1} /></mesh>
          </Bob>
        );
      })}

      {has('d-bunting') && <FlagLine from={[-8, 4.2, 1]} to={[8, 4.2, 1]} count={26} sag={0.9} colors={theme.flags} size={[0.3, 0.4]} seed={3} />}
      {has('d-lights') && Array.from({ length: 28 }, (_, i) => {
        const t = i / 27;
        return <mesh key={i} position={[-8 + t * 16, 3.4 - Math.sin(t * Math.PI) * 0.7, 3.2]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color={theme.flags[i % theme.flags.length]} emissive={theme.flags[i % theme.flags.length]} emissiveIntensity={lights ? 1.8 : 0.3} /></mesh>;
      })}
      {has('d-stars') && [-6, -3.5, 3.5, 6].map((x, i) => (
        <Bob key={x} position={[x, 6.2 + (i % 2) * 0.6, -3]} amp={0.25} speed={0.6} phase={i}><mesh><octahedronGeometry args={[0.4, 0]} /><meshStandardMaterial color="#ffe58a" emissive="#ffd24a" emissiveIntensity={1.6} /></mesh></Bob>
      ))}
      {has('d-balloons') && Array.from({ length: 7 }, (_, i) => (
        <Bob key={i} position={[-6.5 + (i % 4) * 0.5 + (i > 3 ? 12.5 : 0), 3 + (i % 3) * 0.5, 0]} amp={0.12} speed={0.8} phase={i}>
          <mesh><sphereGeometry args={[0.32, 12, 10]} /><meshStandardMaterial color={theme.flags[i % theme.flags.length]} emissive={theme.flags[i % theme.flags.length]} emissiveIntensity={0.4} roughness={0.3} /></mesh>
          <mesh position={[0, -0.8, 0]}><cylinderGeometry args={[0.005, 0.005, 1.1, 4]} /><meshBasicMaterial color="#fff" /></mesh>
        </Bob>
      ))}
      {has('d-flowers') && (
        <group position={[0, 0, 4.4]}>
          <mesh position={[0, 1.4, 0]}><torusGeometry args={[1.4, 0.1, 8, 28, Math.PI]} /><meshStandardMaterial color="#6fcf97" /></mesh>
          {Array.from({ length: 12 }, (_, i) => { const a = (i / 11) * Math.PI; return <mesh key={i} position={[Math.cos(a) * 1.4, 1.4 + Math.sin(a) * 1.4, 0]}><sphereGeometry args={[0.13, 8, 6]} /><meshStandardMaterial color={theme.flags[i % theme.flags.length]} emissive={theme.flags[i % theme.flags.length]} emissiveIntensity={0.4} /></mesh>; })}
        </group>
      )}
      {has('d-pumpkins') && [[-7.4, 3.6], [7.4, 3.6]].map((p, i) => (
        <group key={i} position={[p[0], 0, p[1]]}>
          <Pumpkin position={[0, 0.3, 0]} scale={0.6} face="grin" />
          <Pumpkin position={[0.5, 0.25, 0.3]} scale={0.45} face="smile" color="#ffd24a" />
          <Pumpkin position={[0.1, 0.8, 0.1]} scale={0.38} face="star-eyes" color="#ff9bd8" />
        </group>
      ))}

      {/* pumpkin patch & giant festival pumpkin */}
      <group position={[-5.6, 0, 1]}>
        <Bob position={[0, giant * 0.62, 0]} amp={0.03}><Pumpkin position={[0, 0, 0]} scale={giant} face="smile" glow={0.8} /></Bob>
        <Html center position={[0, giant * 1.5 + 0.4, 0]} style={{ pointerEvents: 'none' }}><span className="whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-xs font-extrabold text-ink" aria-hidden="true">🎃 Festival pumpkin: {pumpkinStage}/5</span></Html>
      </group>
      {pumpkins.slice(0, 5).map((p, i) => (
        <group key={i} position={[-3.8 + i * 0.95, 0, 2.2 + (i % 2) * 0.3]}>
          <Pumpkin position={[0, 0.3, 0]} scale={0.5} color={p.design.color} face={p.design.face} shape={p.design.shape} />
        </group>
      ))}

      {/* costume showcase */}
      {costumes.slice(0, 5).map((c, i) => {
        const x = -4 + i * 2;
        return (
          <group key={i} position={[x, 0, 4.6]} onClick={(e) => { e.stopPropagation(); onCostume(i); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
            <Bob position={[0, 0, 0]} amp={selectedCostume === i ? 0.18 : 0.04} speed={selectedCostume === i ? 3 : 1} phase={i}><group scale={selectedCostume === i ? 0.85 : 0.72}><CostumeFigure d={c.design} /></group></Bob>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}><circleGeometry args={[0.65, 20]} /><meshStandardMaterial color={selectedCostume === i ? '#ffd24a' : theme.accent} emissive={selectedCostume === i ? '#ffd24a' : theme.accent} emissiveIntensity={0.4} /></mesh>
            <Html center position={[0, 2.35, 0]} style={{ pointerEvents: 'none' }}><span className="whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-xs font-extrabold text-ink" aria-hidden="true">{c.name}</span></Html>
          </group>
        );
      })}

      {/* parade */}
      {parade && friends.slice(0, 5).map((f, i) => (
        <Mover key={i} z={7 - (i % 2) * 0.5} from={-12 - i * 2.5} to={12} speed={1.2}>
          <CharacterModel species={f.species} color={f.color} accent={f.accent} costume={f.costume} accessory={f.accessory} animation={i % 2 ? 'dance' : 'wave'} expression="excited" scale={0.9} phase={i} />
        </Mover>
      ))}
      {!parade && friends.slice(0, 3).map((f, i) => (
        <CharacterModel key={i} species={f.species} color={f.color} accent={f.accent} costume={f.costume} accessory={f.accessory} animation={(['wave', 'dance', 'bounce'] as const)[i]} expression="happy" position={[3 + i * 1.6, 0, 1.4 + (i % 2) * 0.6]} scale={0.95} phase={i * 1.3} />
      ))}

      {/* wishes drifting into the sky */}
      {Array.from({ length: Math.min(wishes, 12) }, (_, i) => (
        <Bob key={i} position={[-5 + (i % 6) * 2, 7 + Math.floor(i / 6) * 1.2, -8]} amp={0.3} speed={0.5} phase={i}>
          <mesh><octahedronGeometry args={[0.22, 0]} /><meshStandardMaterial color="#fff2a8" emissive="#ffd24a" emissiveIntensity={1.8} /></mesh>
        </Bob>
      ))}
      {[[-10, 8, -9], [10, 9, -12]].map((p, i) => <Cloud key={i} position={p as [number, number, number]} scale={2.2} seed={i + 4} color="#ffd9ec" />)}
      <Lantern position={[0, 2.2, 6]} scale={1.4} color={theme.accent} />
      <OrbitControls enablePan={false} minDistance={7} maxDistance={15} minPolarAngle={0.9} maxPolarAngle={1.55} minAzimuthAngle={-0.9} maxAzimuthAngle={0.9} target={[0, 1.6, 0]} enableDamping />
    </>
  );
}
