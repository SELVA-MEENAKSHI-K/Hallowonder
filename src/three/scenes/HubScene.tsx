import { useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { SkyDome } from '../Sky';
import { AmbientDrift, Bob, motionScale } from '../common';
import { Cloud, FloatingIsland, Ground, Lantern, MagicTree, Portal, Pumpkin, Butterfly } from '../props';
import { CharacterModel } from '../CharacterModel';
import { useQuality } from '../SceneCanvas';
import { MODULES } from '@/content/modules';

function Rig() {
  const { camera, pointer } = useThree();
  useEffect(() => {
    camera.position.set(0, 3.6, 12.5);
  }, [camera]);
  useFrame(() => {
    const m = motionScale();
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 1.4 * m, 0.04);
    camera.lookAt(0, 2.1, 0);
  });
  return null;
}

export function HubScene({ onSelect }: { onSelect: (path: string) => void }) {
  const q = useQuality();
  const [hover, setHover] = useState<string | null>(null);
  const n = MODULES.length;
  return (
    <>
      <color attach="background" args={['#1c1450']} />
      <fog attach="fog" args={['#3b2a8c', 20, 60]} />
      <SkyDome top="#1c1450" mid="#5b3bbd" bottom="#ff9bd8" />
      <AmbientDrift colorA="#ffd9a8" colorB="#b9a4ff" base={1} />
      <directionalLight position={[3, 8, 6]} intensity={1.1} color="#ffe2c4" />
      <Stars radius={60} depth={25} count={Math.round(1800 * q.particles)} factor={4} fade speed={0.5} />
      <Sparkles count={Math.round(70 * q.particles)} scale={[18, 6, 8]} position={[0, 3, 0]} size={5} speed={0.3} color="#ffd24a" />
      <Rig />
      <Ground color="#6fd1a0" radius={14} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 1]}><ringGeometry args={[0, 4, 40]} /><meshStandardMaterial color="#ffd9a8" roughness={1} /></mesh>

      {MODULES.map((m, i) => {
        const a = THREE.MathUtils.degToRad(-72 + (144 / (n - 1)) * i);
        const x = Math.sin(a) * 8.2;
        const z = -Math.cos(a) * 6 + 1.5;
        return (
          <group key={m.id}>
            <Bob position={[x, 2.1, z]} amp={0.1} phase={i}>
              <Portal
                scale={0.85}
                color={m.portalColor}
                inner={m.from}
                hovered={hover === m.id}
                onClick={() => onSelect(m.path)}
                onPointerOver={() => setHover(m.id)}
                onPointerOut={() => setHover(null)}
              />
            </Bob>
            <Html position={[x, 0.15, z + 0.6]} center zIndexRange={[10, 0]}>
              <button
                onClick={() => onSelect(m.path)}
                onMouseEnter={() => setHover(m.id)}
                onMouseLeave={() => setHover(null)}
                className="whitespace-nowrap rounded-full border-2 border-white/60 px-3 py-1.5 font-display text-sm font-extrabold shadow-lg transition-transform hover:scale-110 focus-visible:scale-110"
                style={{ background: `linear-gradient(135deg, ${m.from}, ${m.to})`, color: m.ink }}
                aria-label={`Open ${m.name}`}
              >
                <span aria-hidden="true">{m.emoji} </span>{m.name}
              </button>
            </Html>
          </group>
        );
      })}

      <CharacterModel species="ghost" color="#ffffff" accent="#7c4dff" animation="wave" costume="scarf" position={[-1.6, 0, 3]} scale={1.2} rotationY={0.3} />
      <CharacterModel species="pumpkin" color="#ff8a1f" accent="#2fbf8f" animation="bounce" expression="excited" position={[1.8, 0, 3.2]} scale={1} phase={1.3} />
      <Pumpkin position={[-3.4, 0.3, 3.8]} scale={0.5} face="grin" />
      <Pumpkin position={[3.8, 0.3, 4]} scale={0.45} face="star-eyes" color="#ffd24a" />
      {[[-5.5, 0, 4.5], [5.8, 0, 5]].map((p, i) => <MagicTree key={i} position={p as [number, number, number]} scale={1} leaf={['#ffb3d1', '#b9a4ff'][i]} />)}
      {[[-2.8, 0, 1.2], [2.9, 0, 1.4]].map((p, i) => (
        <group key={i} position={p as [number, number, number]}>
          <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.04, 0.05, 1.4, 6]} /><meshStandardMaterial color="#5a3d1a" /></mesh>
          <Lantern position={[0, 1.55, 0]} scale={1.2} phase={i} />
        </group>
      ))}
      <Cloud position={[-9, 8, -8]} scale={2} seed={3} />
      <Cloud position={[9, 7, -10]} scale={2.2} seed={5} color="#ffd9ec" />
      <FloatingIsland position={[-11, 5.5, -8]} scale={1} grass="#b9a4ff"><MagicTree scale={0.7} leaf="#ffb3d1" /></FloatingIsland>
      <FloatingIsland position={[11.5, 6.2, -9]} scale={1.1} grass="#ffd24a"><Pumpkin position={[0, 0.3, 0]} /></FloatingIsland>
      {Array.from({ length: q.quality === 'low' ? 2 : 4 }, (_, i) => (
        <Butterfly key={i} center={[(i - 1.5) * 3, 3, 3]} radius={2} color={['#ffb3d1', '#ffd24a', '#8fe3c0', '#b9a4ff'][i]} phase={i * 2} />
      ))}
    </>
  );
}
