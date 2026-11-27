import { useMemo } from 'react';
import { Sparkles } from '@react-three/drei';
import type { FantasyLocation } from '@/content/fantasy';
import { seeded, hashString } from '@/lib/id';
import { Butterfly, Cloud, FantasyHouse, Flower, Lantern, MagicTree, Mushroom, Pumpkin } from '../props';
import { Bob } from '../common';
import { Box, type V3 } from './parts';

function Lollipop({ position, color, scale = 1 }: { position: V3; color: string; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.03, 0.03, 1, 6]} /><meshStandardMaterial color="#fff4e0" /></mesh>
      <mesh position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.32, 0.1, 18]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} /></mesh>
      <mesh position={[0, 1.15, 0.06]} rotation={[0, 0, 0]}><torusGeometry args={[0.18, 0.03, 6, 20]} /><meshStandardMaterial color="#ffffff" /></mesh>
    </group>
  );
}

function Gumdrop({ position, color }: { position: V3; color: string }) {
  return (
    <mesh position={position} scale={[1, 0.8, 1]}>
      <sphereGeometry args={[0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
    </mesh>
  );
}

function Castle({ position, color, roof }: { position: V3; color: string; roof: string }) {
  return (
    <group position={position}>
      <Box position={[0, 1.4, 0]} size={[3.2, 2.8, 2]} color={color} />
      {[-1.8, 1.8].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.9, 0]}><cylinderGeometry args={[0.55, 0.6, 3.8, 12]} /><meshStandardMaterial color={color} /></mesh>
          <mesh position={[0, 4.4, 0]}><coneGeometry args={[0.75, 1.5, 12]} /><meshStandardMaterial color={roof} /></mesh>
          <Box position={[0, 2.8, 0.55]} size={[0.22, 0.4, 0.03]} color="#ffe58a" emissive="#ffe58a" ei={1.1} />
        </group>
      ))}
      <mesh position={[0, 4.0, 0]}><cylinderGeometry args={[0.7, 0.8, 2.4, 12]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[0, 5.7, 0]}><coneGeometry args={[0.95, 1.8, 12]} /><meshStandardMaterial color={roof} /></mesh>
      <Box position={[0, 0.65, 1.02]} size={[0.8, 1.3, 0.06]} color="#7a4a5a" />
      {[-1, 1].map((x) => <Box key={x} position={[x, 1.6, 1.02]} size={[0.3, 0.45, 0.03]} color="#ffe58a" emissive="#ffe58a" ei={1.1} />)}
      {[0, 1, 2, 3, 4].map((i) => <Box key={i} position={[-1.4 + i * 0.7, 2.95, 0.9]} size={[0.4, 0.3, 0.3]} color={i % 2 ? '#ffffff' : color} />)}
    </group>
  );
}

/** Procedural dreamland environment built from the location's palette and prop list. */
export function FantasyScene({ loc }: { loc: FantasyLocation }) {
  const items = useMemo(() => {
    const r = seeded(hashString(loc.id));
    const out: { kind: string; p: V3; s: number; c: string; i: number }[] = [];
    const accentColors = ['#ff9bd8', '#ffd24a', '#8fe3c0', '#b9a4ff', '#ff8a1f', '#8ecbff'];
    const place = (kind: string, count: number, rMin: number, rMax: number, backOnly = false, yBase = 0) => {
      for (let i = 0; i < count; i++) {
        let x = 0, z = 0, tries = 0;
        do {
          const a = r() * Math.PI * 2;
          const d = rMin + r() * (rMax - rMin);
          x = Math.cos(a) * d;
          z = Math.sin(a) * d * 0.8 - 1;
          tries++;
        } while (tries < 20 && ((Math.abs(x) < 4.2 && z > -3 && z < 3.2) || (backOnly && z > -2.5)));
        out.push({ kind, p: [x, yBase, z], s: 0.7 + r() * 0.7, c: accentColors[Math.floor(r() * accentColors.length)], i });
      }
    };
    loc.props.forEach((k) => {
      switch (k) {
        case 'house': place('house', 4, 5, 10, true); break;
        case 'tree': place('tree', 9, 4.5, 11); break;
        case 'pumpkin': place('pumpkin', 9, 4, 9); break;
        case 'lantern': place('lantern', 7, 3.5, 9); break;
        case 'cloud': place('cloud', 6, 5, 12, true, 4 + r() * 3); break;
        case 'candy': place('candy', 10, 4, 9); break;
        case 'flower': place('flower', 24, 3, 10); break;
        case 'mushroom': place('mushroom', 9, 4, 9); break;
        case 'star': place('star', 10, 4, 12, false, 3 + r() * 3); break;
        case 'castle': out.push({ kind: 'castle', p: [0, 0, -7], s: 1, c: '#ffb3d1', i: 0 }); break;
        case 'butterfly': place('butterfly', 4, 2, 6, false, 2); break;
        case 'firefly': break;
      }
    });
    return out;
  }, [loc]);
  const p = loc.palette;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}><circleGeometry args={[16, 48]} /><meshStandardMaterial color={p.ground} roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.8]}><circleGeometry args={[3.6, 36]} /><meshStandardMaterial color={p.light} roughness={1} transparent opacity={0.45} /></mesh>
      {items.map((it, idx) => {
        const key = `${it.kind}-${idx}`;
        switch (it.kind) {
          case 'house': return <FantasyHouse key={key} position={it.p} scale={1.2 + it.s * 0.3} wall={it.c} roof={['#7c4dff', '#ff8a1f', '#2fbf8f'][idx % 3]} style={['cottage', 'pumpkin-cottage', 'tower', 'mushroom'][idx % 4]} rotationY={it.s} />;
          case 'tree': return <MagicTree key={key} position={it.p} scale={1.1 + it.s * 0.5} leaf={loc.id === 'friendship-forest' ? ['#8fe3c0', '#6fd1a0', '#a8f0d0'][idx % 3] : it.c} kind={loc.id === 'moonlight-garden' ? 'round' : 'round'} glow={0.45} />;
          case 'pumpkin': return <Pumpkin key={key} position={[it.p[0], 0.3 * it.s, it.p[2]]} scale={0.45 * it.s} face={['smile', 'grin', 'happy-eyes', 'star-eyes'][idx % 4]} color={['#ff8a1f', '#ffb35c', '#ffd24a'][idx % 3]} rotationY={it.s * 3} />;
          case 'lantern': return (
            <group key={key} position={it.p}>
              <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.035, 0.045, 1.6, 6]} /><meshStandardMaterial color="#5a3d1a" /></mesh>
              <Lantern position={[0, 1.7, 0]} scale={1.3} phase={idx} color={['#ffb35c', '#ffd24a', '#ff9bd8'][idx % 3]} />
            </group>
          );
          case 'cloud': return <Cloud key={key} position={it.p} scale={1.5 + it.s} seed={idx + 3} color="#ffffff" />;
          case 'candy': return idx % 2 ? <Lollipop key={key} position={it.p} color={it.c} scale={it.s} /> : <Gumdrop key={key} position={[it.p[0], 0, it.p[2]]} color={it.c} />;
          case 'flower': return <Flower key={key} position={it.p} color={it.c} scale={1.4 + it.s * 0.6} glow={loc.id === 'moonlight-garden' ? 1 : 0.4} />;
          case 'mushroom': return <Mushroom key={key} position={it.p} scale={1.3 + it.s} cap={it.c} />;
          case 'star': return <Bob key={key} position={it.p} amp={0.3} speed={0.6} phase={idx}><mesh><octahedronGeometry args={[0.2 * it.s, 0]} /><meshStandardMaterial color="#ffe58a" emissive="#ffd24a" emissiveIntensity={1.6} /></mesh></Bob>;
          case 'castle': return <Castle key={key} position={it.p} color="#ffb3d1" roof="#7c4dff" />;
          case 'butterfly': return <Butterfly key={key} center={it.p} radius={2.4} color={it.c} phase={idx * 2} />;
          default: return null;
        }
      })}
      <Sparkles count={loc.props.includes('firefly') ? 90 : 40} scale={[16, 5, 12]} position={[0, 2, -1]} size={loc.props.includes('firefly') ? 6 : 4} speed={0.3} color={loc.props.includes('firefly') ? '#ffe58a' : p.light} />
    </group>
  );
}
