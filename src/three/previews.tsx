import type { ReactNode } from 'react';
import { OrbitControls, Sparkles } from '@react-three/drei';
import { CharacterModel, type CharacterModelProps } from './CharacterModel';
import { Butterfly, FantasyHouse, Flower, Lantern, Pumpkin } from './props';
import { SceneCanvas, SceneFallback, useQuality } from './SceneCanvas';
import { Bob } from './common';
import { useMotionOK } from '@/store/useSettings';

type V3 = [number, number, number];

function StageLights({ tint = '#ffd9a8' }: { tint?: string }) {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#7c4dff', 1.0]} />
      <directionalLight position={[3, 5, 4]} intensity={1.3} color={tint} />
      <pointLight position={[-3, 2, 3]} intensity={8} color="#ffb3d1" distance={10} />
    </>
  );
}

function StageFloor({ color = '#c9bdf2' }: { color?: string }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <circleGeometry args={[2.2, 40]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

function Controls() {
  const ok = useMotionOK();
  return <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={Math.PI / 3.2} maxPolarAngle={Math.PI / 2.1} autoRotate={ok} autoRotateSpeed={1.2} target={[0, 0.9, 0]} />;
}

interface StageProps {
  className?: string;
  label: string;
  bg: string;
  fallbackEmoji: string[];
  children: ReactNode;
  cam?: V3;
  floor?: string;
  testId?: string;
}
function Stage({ className = 'h-72', label, bg, fallbackEmoji, children, cam = [0, 1.7, 4.2], floor, testId }: StageProps) {
  const q = useQuality();
  return (
    <SceneCanvas
      className={`${className} overflow-hidden rounded-[28px]`}
      label={label}
      camera={{ position: cam, fov: 42 }}
      background={bg}
      testId={testId}
      fallback={<SceneFallback emojis={fallbackEmoji} from={bg} to="#7c4dff" />}
    >
      <color attach="background" args={[bg]} />
      <StageLights />
      <StageFloor color={floor} />
      <Sparkles count={Math.round(30 * q.particles)} scale={[4, 3, 4]} position={[0, 1.5, 0]} size={4} speed={0.3} color="#ffd24a" />
      <Controls />
      {children}
    </SceneCanvas>
  );
}

/* ------------------------------------------------------------------ */
export function CharacterStage({ character, className, testId }: { character: Omit<CharacterModelProps, 'position'>; className?: string; testId?: string }) {
  return (
    <Stage className={className} label="Your character, turning slowly" bg="#4c2fa8" fallbackEmoji={['👻', '✨', '🎃']} testId={testId}>
      <CharacterModel {...character} scale={1.5} position={[0, 0, 0]} />
    </Stage>
  );
}

/* ------------------------------------------------------------------ */
export interface PumpkinDesign {
  color: string;
  face: string;
  shape: string;
  decor: string[];
}

function PumpkinWithDecor({ d }: { d: PumpkinDesign }) {
  return (
    <group>
      <Pumpkin position={[0, 0.65, 0]} scale={1.4} color={d.color} face={d.face} shape={d.shape} glow={0.7} />
      {d.decor.includes('stars') && [[-0.9, 1.2, 0.6], [0.9, 1.4, 0.4], [0.2, 1.9, 0.5]].map((p, i) => (
        <Bob key={i} position={p as V3} amp={0.08} phase={i}><mesh><octahedronGeometry args={[0.12, 0]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={1} /></mesh></Bob>
      ))}
      {d.decor.includes('hearts') && [[-0.7, 0.7, 0.85], [0.75, 0.55, 0.85]].map((p, i) => (
        <group key={i} position={p as V3}>
          <mesh position={[-0.05, 0.03, 0]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color="#ff5d9e" emissive="#ff5d9e" emissiveIntensity={0.5} /></mesh>
          <mesh position={[0.05, 0.03, 0]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color="#ff5d9e" emissive="#ff5d9e" emissiveIntensity={0.5} /></mesh>
          <mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.1, 0.12, 4]} /><meshStandardMaterial color="#ff5d9e" emissive="#ff5d9e" emissiveIntensity={0.5} /></mesh>
        </group>
      ))}
      {d.decor.includes('leaves') && [-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.2, 1.62, 0.1]} rotation={[0.3, 0, s * 0.8]} scale={[1, 1.6, 0.3]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color="#e0702a" /></mesh>
      ))}
      {d.decor.includes('flowers') && [[-0.55, 1.35, 0.45], [0.55, 1.4, 0.4]].map((p, i) => <Flower key={i} position={[p[0], p[1] - 0.4, p[2]]} scale={1.4} color={i ? '#ffffff' : '#ffb3d1'} />)}
      {d.decor.includes('dots') && ['#ff5d9e', '#4aa8ff', '#2fbf8f', '#ffd24a', '#b9a4ff', '#ff8a1f'].map((c, i) => (
        <mesh key={c} position={[Math.cos(i * 1.05) * 0.86, 0.55 + Math.sin(i * 1.7) * 0.25, Math.sin(i * 1.05) * 0.55 + 0.1]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.4} /></mesh>
      ))}
      {d.decor.includes('hat') && (
        <group position={[0, 1.55, 0]} rotation={[0, 0, 0.1]}>
          <mesh><cylinderGeometry args={[0.55, 0.55, 0.05, 20]} /><meshStandardMaterial color="#7c4dff" /></mesh>
          <mesh position={[0, 0.4, 0]}><coneGeometry args={[0.36, 0.8, 16]} /><meshStandardMaterial color="#7c4dff" /></mesh>
        </group>
      )}
    </group>
  );
}

export function PumpkinStage({ design, className, testId }: { design: PumpkinDesign; className?: string; testId?: string }) {
  return (
    <Stage className={className} label="Your pumpkin design" bg="#4c2fa8" fallbackEmoji={['🎃', '⭐', '✨']} cam={[0, 1.6, 4]} testId={testId}>
      <PumpkinWithDecor d={design} />
      <pointLight position={[0, 0.8, 0.6]} intensity={5} color="#ffd24a" distance={4} />
    </Stage>
  );
}

/* ------------------------------------------------------------------ */
export interface HouseDesign {
  style: string;
  color: string;
  roof: string;
  decor: string[];
}

export function HouseWithDecor({ d, position = [0, 0, 0] as V3, scale = 1.5 }: { d: HouseDesign; position?: V3; scale?: number }) {
  const s = d.style;
  return (
    <group position={position}>
      <FantasyHouse style={s} wall={d.color} roof={d.roof} scale={scale} />
      {d.decor.includes('lanterns') && [-0.9, 0.9].map((x, i) => <Lantern key={i} position={[x * scale * 0.85, 1.3 * scale * 0.7, 0.9 * scale * 0.7]} scale={0.9} hang phase={i} />)}
      {d.decor.includes('pumpkins') && [[-0.6, 0.15, 1.5], [0.7, 0.12, 1.4]].map((p, i) => <Pumpkin key={i} position={[p[0] * scale * 0.8, p[1], p[2] * scale * 0.7]} scale={0.3} face="smile" />)}
      {d.decor.includes('garland') && Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-1 + i * 0.25, 1.15 + Math.sin(i * 0.8) * 0.06, 1 * scale * 0.55]}><sphereGeometry args={[0.06, 8, 6]} /><meshStandardMaterial color={['#ff8a1f', '#ffd24a', '#e24a4a'][i % 3]} /></mesh>
      ))}
      {d.decor.includes('butterflies') && <><Butterfly center={[0, 1.8, 0.5]} radius={1.2} phase={0} /><Butterfly center={[0, 1.4, 0.5]} radius={1.4} phase={2} color="#ffd24a" /></>}
      {d.decor.includes('stars') && [[-1.2, 2.5, 0], [1.2, 2.8, 0.2], [0, 3.1, 0.3]].map((p, i) => (
        <Bob key={i} position={p as V3} amp={0.08} phase={i}><mesh><octahedronGeometry args={[0.13, 0]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={1} /></mesh></Bob>
      ))}
      {d.decor.includes('flowers') && [-0.5, -0.2, 0.2, 0.5].map((x, i) => <Flower key={i} position={[x * scale, 0, 1.1 * scale * 0.6]} color={['#ffb3d1', '#ffffff', '#ffd24a', '#b9a4ff'][i]} />)}
    </group>
  );
}

export function HouseStage({ design, className, testId }: { design: HouseDesign; className?: string; testId?: string }) {
  return (
    <Stage className={className} label="Your magical house" bg="#4c2fa8" fallbackEmoji={['🏡', '🏮', '✨']} cam={[0, 2.2, 6]} floor="#8fe3c0" testId={testId}>
      <HouseWithDecor d={design} scale={1.6} />
    </Stage>
  );
}

/* ------------------------------------------------------------------ */
export interface CostumeDesign {
  top: string;
  head: string;
  extras: string[];
  color: string;
  skin: string;
}

function CostumeFigure({ d }: { d: CostumeDesign }) {
  const c = d.color;
  return (
    <group>
      {/* legs */}
      {[-0.14, 0.14].map((x) => <mesh key={x} position={[x, 0.3, 0]}><capsuleGeometry args={[0.09, 0.4, 4, 8]} /><meshStandardMaterial color="#4a3a8c" /></mesh>)}
      {/* body */}
      <mesh position={[0, 0.95, 0]}><capsuleGeometry args={[0.3, 0.45, 6, 12]} /><meshStandardMaterial color={c} roughness={0.7} /></mesh>
      {/* top style */}
      {d.top === 'cape' && <mesh position={[0, 0.85, -0.25]} rotation={[0.15, 0, 0]}><coneGeometry args={[0.55, 1, 14, 1, true]} /><meshStandardMaterial color="#ffd24a" side={2} /></mesh>}
      {d.top === 'robe' && <mesh position={[0, 0.65, 0]}><coneGeometry args={[0.52, 1.1, 16]} /><meshStandardMaterial color={c} roughness={0.7} /></mesh>}
      {d.top === 'tunic' && <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.34, 0.5, 0.45, 14]} /><meshStandardMaterial color="#2fbf8f" /></mesh>}
      {d.top === 'kimono-style' && <mesh position={[0, 0.95, 0.27]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.25, 0.25, 0.04]} /><meshStandardMaterial color="#ffffff" /></mesh>}
      {d.top === 'poncho' && <mesh position={[0, 0.95, 0]}><coneGeometry args={[0.62, 0.8, 4]} /><meshStandardMaterial color="#ff9bd8" /></mesh>}
      {d.top === 'coat' && <mesh position={[0, 0.75, 0]}><cylinderGeometry args={[0.33, 0.42, 0.7, 14]} /><meshStandardMaterial color="#c24a3a" /></mesh>}
      {/* arms */}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.42, 1, 0]} rotation={[0, 0, s * 0.35]}><capsuleGeometry args={[0.07, 0.35, 4, 8]} /><meshStandardMaterial color={c} /></mesh>)}
      {/* head */}
      <mesh position={[0, 1.6, 0]}><sphereGeometry args={[0.3, 20, 16]} /><meshStandardMaterial color={d.skin} roughness={0.7} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.11, 1.64, 0.26]}><sphereGeometry args={[0.035, 8, 6]} /><meshStandardMaterial color="#2a1b5e" /></mesh>)}
      <mesh position={[0, 1.54, 0.28]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.07, 0.015, 6, 12, Math.PI]} /><meshStandardMaterial color="#8a2a4a" /></mesh>
      {/* head wear */}
      {d.head === 'wizard-hat' && <group position={[0, 1.85, 0]}><mesh><cylinderGeometry args={[0.42, 0.42, 0.04, 18]} /><meshStandardMaterial color="#7c4dff" /></mesh><mesh position={[0, 0.35, 0]}><coneGeometry args={[0.28, 0.7, 14]} /><meshStandardMaterial color="#7c4dff" /></mesh></group>}
      {d.head === 'crown' && <group position={[0, 1.88, 0]}><mesh><cylinderGeometry args={[0.24, 0.26, 0.15, 12]} /><meshStandardMaterial color="#ffd24a" emissive="#ffb300" emissiveIntensity={0.4} /></mesh>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[Math.cos((i / 5) * 6.28) * 0.22, 0.14, Math.sin((i / 5) * 6.28) * 0.22]}><coneGeometry args={[0.05, 0.13, 5]} /><meshStandardMaterial color="#ffd24a" /></mesh>)}</group>}
      {d.head === 'flower-crown' && <group position={[0, 1.83, 0]}>{Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[Math.cos((i / 8) * 6.28) * 0.3, 0, Math.sin((i / 8) * 6.28) * 0.3]}><sphereGeometry args={[0.06, 8, 6]} /><meshStandardMaterial color={['#ff9bd8', '#fff', '#ffd24a'][i % 3]} /></mesh>)}</group>}
      {d.head === 'top-hat' && <group position={[0, 1.88, 0]}><mesh><cylinderGeometry args={[0.4, 0.4, 0.04, 18]} /><meshStandardMaterial color="#2a1b5e" /></mesh><mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.24, 0.24, 0.5, 16]} /><meshStandardMaterial color="#2a1b5e" /></mesh><mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.245, 0.245, 0.08, 16]} /><meshStandardMaterial color="#e24a4a" /></mesh></group>}
      {d.head === 'leaf-hat' && <group position={[0, 1.88, 0]}>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[Math.cos((i / 5) * 6.28) * 0.18, 0.05, Math.sin((i / 5) * 6.28) * 0.18]} rotation={[0.8, (i / 5) * 6.28, 0]} scale={[0.6, 1.4, 0.2]}><sphereGeometry args={[0.15, 8, 6]} /><meshStandardMaterial color={['#e0702a', '#ffb300', '#c24a3a'][i % 3]} /></mesh>)}</group>}
      {d.head === 'party-hat' && <group position={[0, 1.85, 0]} rotation={[0, 0, -0.15]}><mesh position={[0, 0.3, 0]}><coneGeometry args={[0.24, 0.6, 14]} /><meshStandardMaterial color="#ff7bb8" /></mesh><mesh position={[0, 0.62, 0]}><sphereGeometry args={[0.06, 8, 6]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={0.6} /></mesh></group>}
      {/* extras */}
      {d.extras.includes('wings') && [-1, 1].map((s) => <mesh key={s} position={[s * 0.5, 1.15, -0.25]} rotation={[0, s * 0.5, s * 0.5]} scale={[0.9, 1.2, 0.05]}><sphereGeometry args={[0.32, 12, 8]} /><meshStandardMaterial color="#b9a4ff" emissive="#b9a4ff" emissiveIntensity={0.4} transparent opacity={0.85} /></mesh>)}
      {d.extras.includes('wand') && <group position={[0.62, 0.9, 0.2]} rotation={[0.2, 0, -0.4]}><mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.015, 0.015, 0.6, 6]} /><meshStandardMaterial color="#7a4a2a" /></mesh><mesh position={[0, 0.52, 0]}><octahedronGeometry args={[0.09, 0]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={1.2} /></mesh></group>}
      {d.extras.includes('lantern') && <Lantern position={[-0.7, 0.8, 0.2]} scale={0.9} />}
      {d.extras.includes('umbrella') && <group position={[0.6, 1.1, 0.1]} rotation={[0, 0, -0.25]}><mesh position={[0, -0.1, 0]}><cylinderGeometry args={[0.012, 0.012, 1.1, 6]} /><meshStandardMaterial color="#5a3d1a" /></mesh><mesh position={[0, 0.5, 0]}><sphereGeometry args={[0.5, 14, 8, 0, 6.28, 0, Math.PI / 2]} /><meshStandardMaterial color="#e24a4a" side={2} /></mesh></group>}
      {d.extras.includes('fan') && <mesh position={[0.62, 1.0, 0.25]} rotation={[0, 0.4, 0.2]}><circleGeometry args={[0.25, 10, 0.4, 2.4]} /><meshStandardMaterial color="#ff7bb8" side={2} /></mesh>}
      {d.extras.includes('flower') && <Flower position={[-0.45, 0.85, 0.3]} scale={1.8} color="#ffb300" />}
    </group>
  );
}

export function CostumeStage({ design, className, testId }: { design: CostumeDesign; className?: string; testId?: string }) {
  return (
    <Stage className={className} label="Your costume on a friendly model" bg="#4c2fa8" fallbackEmoji={['🎭', '👑', '✨']} cam={[0, 1.7, 4.6]} testId={testId}>
      <Bob position={[0, 0, 0]} amp={0.05}><CostumeFigure d={design} /></Bob>
    </Stage>
  );
}

export { CostumeFigure };
