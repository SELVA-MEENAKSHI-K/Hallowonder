import { useEffect, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { SceneCanvas, SceneFallback, useQuality } from '../SceneCanvas';
import { SkyDome } from '../Sky';
import { AmbientDrift } from '../common';
import { CharacterModel } from '../CharacterModel';
import { Hotspots, type HotspotItem } from './Hotspots';
import { useAmbient } from '../useAmbient';
import type { Species } from '@/types';

export interface EnvPalette {
  sky: string;
  fog: string;
  ground: string;
  accent: string;
  light: string;
}
export interface EnvCharacter {
  id: string;
  species: Species;
  color: string;
  accent: string;
  position: [number, number, number];
  costume?: string;
  accessory?: string;
}

interface Props {
  label: string;
  palette: EnvPalette;
  ambient: string;
  scene: ReactNode;
  characters: EnvCharacter[];
  items: HotspotItem[];
  found: Set<string>;
  activeId?: string | null;
  onSelect: (id: string) => void;
  onCharacter?: (id: string) => void;
  highlightCharacter?: boolean;
  fallbackEmojis: string[];
  className?: string;
  /** how far the camera should look (default 8.5) */
  testId?: string;
  night?: boolean;
}

function Skyline({ palette, night }: { palette: EnvPalette; night: boolean }) {
  const q = useQuality();
  const { scene } = useThree();
  useEffect(() => {
    scene.fog = new THREE.Fog(palette.fog, 14, 46);
    return () => {
      scene.fog = null;
    };
  }, [scene, palette.fog]);
  return (
    <>
      <SkyDome top={palette.sky} mid={palette.fog} bottom={palette.light} />
      {night && <Stars radius={70} depth={30} count={Math.round(2000 * q.particles)} factor={4} fade speed={0.5} />}
      <AmbientDrift colorA={palette.light} colorB={palette.fog} base={1.05} range={0.12} />
      <directionalLight position={[-5, 9, 7]} intensity={1.0} color={palette.light} />
      <Sparkles count={Math.round(50 * q.particles)} scale={[14, 5, 10]} position={[0, 2.5, 0]} size={4} speed={0.3} color={palette.light} opacity={0.8} />
    </>
  );
}

function Rig() {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0, 2.5, 8.6);
  }, [camera]);
  useFrame(() => camera.updateProjectionMatrix());
  return null;
}

/** Shared shell for every destination / fantasy-place environment. */
export function EnvironmentCanvas({ label, palette, ambient, scene, characters, items, found, activeId, onSelect, onCharacter, highlightCharacter, fallbackEmojis, className = 'h-[56vh] min-h-[360px]', testId, night = true }: Props) {
  useAmbient(ambient);
  return (
    <SceneCanvas
      className={`${className} overflow-hidden rounded-[28px]`}
      label={label}
      camera={{ position: [0, 2.5, 8.6], fov: 50 }}
      background={palette.sky}
      testId={testId}
      fallback={<SceneFallback emojis={fallbackEmojis} from={palette.sky} to={palette.fog} text="3D is resting on this device. You can still read the story and open every discovery from the list!" />}
    >
      <color attach="background" args={[palette.sky]} />
      <Skyline palette={palette} night={night} />
      <Rig />
      {scene}
      {characters.map((c) => (
        <CharacterModel key={c.id} species={c.species} color={c.color} accent={c.accent} costume={c.costume} accessory={c.accessory} animation="wave" expression="happy" position={c.position} scale={highlightCharacter ? 1.55 : 1.35} onClick={onCharacter ? () => onCharacter(c.id) : undefined} />
      ))}
      <Hotspots items={items} found={found} activeId={activeId} onSelect={onSelect} />
      <OrbitControls enablePan={false} minDistance={5.5} maxDistance={12} minPolarAngle={0.95} maxPolarAngle={1.6} minAzimuthAngle={-0.75} maxAzimuthAngle={0.75} target={[0, 1.6, 0]} enableDamping />
    </SceneCanvas>
  );
}
