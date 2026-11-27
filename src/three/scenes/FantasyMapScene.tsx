import { useState } from 'react';
import { Html, OrbitControls, Sparkles, Stars } from '@react-three/drei';
import { SkyDome } from '../Sky';
import { AmbientDrift } from '../common';
import { Butterfly, Cloud, FantasyHouse, FloatingIsland, Flower, Lantern, MagicTree, Moon, Mushroom, Pumpkin } from '../props';
import { useQuality } from '../SceneCanvas';
import { FANTASY_LOCATIONS, type FantasyLocation } from '@/content/fantasy';

function Miniature({ id, accent }: { id: string; accent: string }) {
  switch (id) {
    case 'pumpkin-town':
      return (<><FantasyHouse style="pumpkin-cottage" wall="#ffb35c" roof="#ff8a1f" scale={0.7} position={[0, 0, 0]} /><Pumpkin position={[0.8, 0.2, 0.5]} scale={0.3} /><Pumpkin position={[-0.8, 0.2, 0.4]} scale={0.25} face="grin" /></>);
    case 'friendship-forest':
      return (<><MagicTree position={[-0.5, 0, 0]} scale={0.6} leaf="#8fe3c0" /><MagicTree position={[0.4, 0, 0.2]} scale={0.5} leaf="#6fd1a0" /><Mushroom position={[0.2, 0, 0.8]} scale={1.4} /><Mushroom position={[-0.7, 0, 0.7]} scale={1.1} cap="#ffd24a" /></>);
    case 'candy-castle':
      return (<><mesh position={[0, 0.5, 0]}><boxGeometry args={[1, 1, 0.8]} /><meshStandardMaterial color="#ffb3d1" /></mesh><mesh position={[-0.6, 0.8, 0]}><cylinderGeometry args={[0.18, 0.2, 1.4, 10]} /><meshStandardMaterial color="#ffb3d1" /></mesh><mesh position={[0.6, 0.8, 0]}><cylinderGeometry args={[0.18, 0.2, 1.4, 10]} /><meshStandardMaterial color="#ffb3d1" /></mesh>{[-0.6, 0.6].map((x) => <mesh key={x} position={[x, 1.75, 0]}><coneGeometry args={[0.28, 0.5, 10]} /><meshStandardMaterial color="#7c4dff" /></mesh>)}<mesh position={[0, 1.3, 0]}><coneGeometry args={[0.45, 0.7, 10]} /><meshStandardMaterial color="#7c4dff" /></mesh></>);
    case 'moonlight-garden':
      return (<>{[-0.7, -0.3, 0.2, 0.7].map((x, i) => <Flower key={x} position={[x, 0, (i % 2) * 0.5 - 0.1]} color="#b9a4ff" scale={2} glow={1} />)}<Lantern position={[0, 0.7, 0]} scale={1.2} color="#d6e6ff" /></>);
    default:
      return (<><Cloud position={[0, 0.4, 0]} scale={0.7} drift={0} range={0} /><FantasyHouse style="cloud-house" wall="#ffffff" roof={accent} scale={0.6} position={[0.6, 0, 0.4]} /><Butterfly center={[0, 1.2, 0]} radius={0.8} /></>);
  }
}

export function FantasyMapScene({ onSelect, hoverId, setHover }: { onSelect: (l: FantasyLocation) => void; hoverId: string | null; setHover: (id: string | null) => void }) {
  const q = useQuality();
  const [grab, setGrab] = useState(false);
  void grab;
  return (
    <>
      <color attach="background" args={['#1c1450']} />
      <fog attach="fog" args={['#4b35a8', 18, 50]} />
      <SkyDome top="#1c1450" mid="#5b3bbd" bottom="#ffb3d1" />
      <AmbientDrift colorA="#ffd9a8" colorB="#b9a4ff" base={1.1} />
      <directionalLight position={[4, 8, 6]} intensity={1.1} color="#ffe2c4" />
      <Stars radius={50} depth={25} count={Math.round(1500 * q.particles)} factor={4} fade speed={0.5} />
      <Moon position={[-14, 10, -26]} scale={2.4} />
      <Sparkles count={Math.round(80 * q.particles)} scale={[14, 6, 10]} position={[0, 2, 0]} size={5} speed={0.3} color="#ffd24a" />
      <Cloud position={[0, -1.5, 0]} scale={4} seed={9} opacity={0.5} />
      {FANTASY_LOCATIONS.map((l, i) => (
        <group key={l.id}>
          <FloatingIsland position={l.mapPosition} scale={hoverId === l.id ? 1.18 : 1} grass={l.palette.ground} rock="#8a7fb8" phase={i}>
            <Miniature id={l.id} accent={l.palette.accent} />
          </FloatingIsland>
          <mesh
            position={[l.mapPosition[0], l.mapPosition[1] + 0.4, l.mapPosition[2]]}
            onClick={(e) => { e.stopPropagation(); if (e.delta <= 6) onSelect(l); }}
            onPointerOver={(e) => { e.stopPropagation(); setHover(l.id); document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { setHover(null); document.body.style.cursor = ''; }}
          >
            <sphereGeometry args={[1.6, 10, 8]} />
            <meshBasicMaterial visible={false} />
          </mesh>
          <Html position={[l.mapPosition[0], l.mapPosition[1] + 2.0, l.mapPosition[2]]} center zIndexRange={[10, 0]}>
            <button
              onClick={() => onSelect(l)}
              onMouseEnter={() => setHover(l.id)}
              onMouseLeave={() => setHover(null)}
              className="whitespace-nowrap rounded-full border-2 border-white/70 bg-[#fff8ee] px-3 py-1.5 font-display text-sm font-extrabold text-ink shadow-lg transition-transform hover:scale-110 focus-visible:scale-110"
              aria-label={`Visit ${l.name}`}
              data-testid={`fantasy-${l.id}`}
            >
              <span aria-hidden="true">{l.emoji} </span>{l.name}
            </button>
          </Html>
        </group>
      ))}
      <OrbitControls enablePan={false} minDistance={8} maxDistance={20} minPolarAngle={0.8} maxPolarAngle={1.5} target={[0, 0.8, 0]} onStart={() => setGrab(true)} onEnd={() => setGrab(false)} enableDamping />
    </>
  );
}
