import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { paint } from '@/three/world/geom';
import type { EggDesign } from '@/content/eggs';
import type { EggStage } from './egg';

/** One egg's pattern, painted once per design (not per frame): ribs, moons, stripes, mist speckle, puffs or scales. */
function paintShell(g: THREE.BufferGeometry, design: EggDesign) {
  const base = new THREE.Color(design.base);
  const mark = new THREE.Color(design.mark);
  paint(g, (x, y, z, c) => {
    c.copy(base);
    const th = Math.atan2(z, x);
    switch (design.pattern) {
      case 'ribs':
        if (Math.cos(th * 8) > 0.55) c.lerp(mark, 0.5);
        break;
      case 'moons':
        if (Math.sin(th * 5 + y * 3) > 0.75) c.copy(mark);
        break;
      case 'stripes':
        if (Math.sin(y * 10) > 0.3) c.lerp(mark, 0.6);
        break;
      case 'puffs':
        if (Math.sin(th * 6) * Math.sin(y * 6) > 0.4) c.lerp(mark, 0.7);
        break;
      case 'scales':
        if ((Math.floor(th * 5) + Math.floor(y * 6)) % 2 === 0) c.lerp(mark, 0.35);
        break;
      case 'mist':
      default:
        c.lerp(mark, Math.max(0, Math.sin(th * 11 + y * 7)) * 0.3);
    }
    c.multiplyScalar(0.85 + 0.25 * ((y + 1) / 2));
  });
}

/** An egg: a stretched sphere with a per-species pattern, a wobble while warming, and three crack stages. */
export function EggModel({ design, stage, warmth, calm, onClick, onHover }: { design: EggDesign; stage: EggStage; warmth: number; calm: boolean; onClick?: () => void; onHover?: (v: boolean) => void }) {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.42, 20, 16);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 1.28);
    g.computeVertexNormals();
    paintShell(g, design);
    return g;
  }, [design]);
  const group = useRef<THREE.Group>(null);
  const hovered = useRef(false);

  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    const t = clock.elapsedTime;
    const wob = calm || stage === 'hatched' ? 0 : (0.02 + warmth * 0.05) * Math.sin(t * 9);
    g.rotation.z = wob;
    g.position.y = stage === 'hatched' ? -10 : (calm ? 0 : Math.sin(t * 1.4) * 0.03);
    g.scale.setScalar(stage === 'hatched' ? 0 : 1 + (hovered.current ? 0.04 : 0));
  });

  const crack = stage === 'cracked1' ? 0.14 : stage === 'cracked2' ? 0.3 : 0;
  return (
    <group
      ref={group}
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); hovered.current = true; onHover?.(true); document.body.style.cursor = onClick ? 'pointer' : ''; }}
      onPointerOut={() => { hovered.current = false; onHover?.(false); document.body.style.cursor = ''; }}
    >
      <mesh geometry={geo}>
        <meshStandardMaterial vertexColors roughness={0.5} />
      </mesh>
      {crack > 0 && (
        <>
          <mesh position={[0.02, 0.08, 0.4]} rotation={[0, 0, 0.3]}><boxGeometry args={[0.02, crack, 0.02]} /><meshStandardMaterial color="#2a1b5e" /></mesh>
          <mesh position={[-0.05, -0.02, 0.4]} rotation={[0, 0, -0.2]}><boxGeometry args={[0.02, crack * 0.7, 0.02]} /><meshStandardMaterial color="#2a1b5e" /></mesh>
        </>
      )}
    </group>
  );
}
