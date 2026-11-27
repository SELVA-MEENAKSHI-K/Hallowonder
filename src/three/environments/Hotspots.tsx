import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { motionScale } from '../common';
import type { V3 } from './parts';

export interface HotspotItem {
  id: string;
  label: string;
  emoji: string;
  position: V3;
  shape: string;
  color: string;
}

function Shape({ shape, color }: { shape: string; color: string }) {
  const mat = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.1} roughness={0.35} />;
  switch (shape) {
    case 'pumpkin':
      return <mesh scale={[1, 0.85, 1]}><sphereGeometry args={[0.24, 14, 12]} />{mat}</mesh>;
    case 'lantern':
      return <mesh><capsuleGeometry args={[0.15, 0.14, 4, 10]} />{mat}</mesh>;
    case 'star':
      return <mesh><octahedronGeometry args={[0.27, 0]} />{mat}</mesh>;
    case 'flower':
      return <mesh><torusKnotGeometry args={[0.15, 0.06, 40, 6, 2, 3]} />{mat}</mesh>;
    case 'cake':
      return <mesh><cylinderGeometry args={[0.24, 0.26, 0.2, 14]} />{mat}</mesh>;
    case 'clock':
      return <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2, 0.07, 8, 20]} />{mat}</mesh>;
    case 'note':
      return <mesh><dodecahedronGeometry args={[0.24, 0]} />{mat}</mesh>;
    case 'candy':
      return <mesh><icosahedronGeometry args={[0.25, 0]} />{mat}</mesh>;
    case 'mushroom':
      return <mesh><coneGeometry args={[0.24, 0.34, 10]} />{mat}</mesh>;
    case 'key':
      return <mesh rotation={[0, 0, 0.6]}><torusGeometry args={[0.16, 0.05, 8, 16]} />{mat}</mesh>;
    default:
      return <mesh><icosahedronGeometry args={[0.25, 1]} />{mat}</mesh>;
  }
}

function Hotspot({ item, found, active, onSelect }: { item: HotspotItem; found: boolean; active: boolean; onSelect: (id: string) => void }) {
  const g = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const color = found ? '#8fe3c0' : item.color;
  useFrame(({ clock }) => {
    if (!g.current) return;
    const m = motionScale();
    g.current.position.y = item.position[1] + Math.sin(clock.elapsedTime * 1.3 + item.position[0]) * 0.1 * m;
    g.current.rotation.y += 0.01 * m;
    const s = THREE.MathUtils.lerp(g.current.scale.x, hover || active ? 1.4 : 1, 0.12);
    g.current.scale.setScalar(s);
    if (ring.current) {
      const k = 1 + ((clock.elapsedTime * 0.5 + item.position[0]) % 1) * 0.8 * (m > 0.5 ? 1 : 0);
      ring.current.scale.setScalar(k);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = found ? 0.15 : 0.6 * (1.8 - k) ;
    }
  });
  return (
    <group position={[item.position[0], 0, item.position[2]]}>
      <group ref={g} position={[0, item.position[1], 0]}>
        <Shape shape={item.shape} color={color} />
        <mesh ref={ring} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.018, 8, 30]} />
          <meshBasicMaterial color={color} transparent opacity={0.5} depthWrite={false} />
        </mesh>
        <mesh scale={2.4}><sphereGeometry args={[0.2, 10, 8]} /><meshBasicMaterial color={color} transparent opacity={found ? 0.05 : 0.12} depthWrite={false} /></mesh>
        <mesh
          onClick={(e) => { e.stopPropagation(); onSelect(item.id); }}
          onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
        >
          <sphereGeometry args={[0.55, 10, 8]} />
          <meshBasicMaterial visible={false} />
        </mesh>
        <Html center position={[0, 0.65, 0]} style={{ pointerEvents: 'none' }} zIndexRange={[10, 0]}>
          <span className={`whitespace-nowrap rounded-full px-2 py-1 text-lg shadow-lg transition-opacity ${hover || active ? 'bg-gold font-display text-sm font-extrabold text-ink' : 'bg-white/85'}`} aria-hidden="true">
            {found ? '✅ ' : ''}{item.emoji}{hover || active ? ` ${item.label}` : ''}
          </span>
        </Html>
      </group>
    </group>
  );
}

export function Hotspots({ items, found, activeId, onSelect }: { items: HotspotItem[]; found: Set<string>; activeId?: string | null; onSelect: (id: string) => void }) {
  return (
    <>
      {items.map((it) => (
        <Hotspot key={it.id} item={it} found={found.has(it.id)} active={activeId === it.id} onSelect={onSelect} />
      ))}
    </>
  );
}
