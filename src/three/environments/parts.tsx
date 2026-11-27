import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { motionScale } from '../common';
import { seeded } from '@/lib/id';

export type V3 = [number, number, number];

/** Triangular prism roof (gable). width along X, height along Y, depth along Z. */
export function Gable({ position, w, h, d, color }: { position: V3; w: number; h: number; d: number; color: string }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={[w / 1.732, d, h / 1.5]}>
      <cylinderGeometry args={[1, 1, 1, 3]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

/** Grid of glowing windows drawn with one InstancedMesh. Faces +Z by default. */
export function Windows({ position, cols, rows, w = 0.22, h = 0.3, gapX = 0.4, gapY = 0.55, color = '#ffe58a', intensity = 1.2, seed = 1, litChance = 0.8, rotationY = 0 }: { position: V3; cols: number; rows: number; w?: number; h?: number; gapX?: number; gapY?: number; color?: string; intensity?: number; seed?: number; litChance?: number; rotationY?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = cols * rows;
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const r = seeded(seed);
    const dummy = new THREE.Object3D();
    const c = new THREE.Color();
    const warm = [new THREE.Color(color), new THREE.Color('#fff4d0'), new THREE.Color('#ffd0f0')];
    let i = 0;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        dummy.position.set((x - (cols - 1) / 2) * gapX, y * gapY, 0);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
        const lit = r() < litChance;
        c.copy(lit ? warm[Math.floor(r() * warm.length)] : new THREE.Color('#2a2560'));
        m.setColorAt(i, c);
        i++;
      }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [cols, rows, gapX, gapY, color, seed, litChance]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <instancedMesh ref={ref} args={[undefined, undefined, count]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial toneMapped={false} color="#ffffff" opacity={Math.min(1, 0.5 + intensity * 0.4)} transparent />
      </instancedMesh>
    </group>
  );
}

export function Box({ position, size, color, rough = 0.85, emissive, ei = 0, rotation }: { position: V3; size: V3; color: string; rough?: number; emissive?: string; ei?: number; rotation?: V3 }) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={rough} emissive={emissive ?? color} emissiveIntensity={ei} />
    </mesh>
  );
}

/** Rounded hill. */
export function Hill({ position, scale, color }: { position: V3; scale: V3; color: string }) {
  return (
    <mesh position={position} scale={scale}>
      <sphereGeometry args={[1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

/** A line of small flags (bunting / papel picado style) hanging between two points with a sag. */
export function FlagLine({ from, to, count = 14, sag = 0.35, colors, size = [0.28, 0.2], flutter = 1, seed = 1 }: { from: V3; to: V3; count?: number; sag?: number; colors: string[]; size?: [number, number]; flutter?: number; seed?: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const pts = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const r = seeded(seed);
    return Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5) / count;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      return { p, c: colors[i % colors.length], ph: r() * 6 };
    });
  }, [from, to, count, sag, colors, seed]);
  useFrame(({ clock }) => {
    const m = motionScale();
    pts.forEach((pt, i) => {
      const mesh = refs.current[i];
      if (mesh) mesh.rotation.x = Math.sin(clock.elapsedTime * 1.4 * flutter + pt.ph) * 0.18 * m;
    });
  });
  return (
    <group>
      <mesh position={new THREE.Vector3(...from).lerp(new THREE.Vector3(...to), 0.5).setY((from[1] + to[1]) / 2 - sag * 0.62)}>
        <boxGeometry args={[0.01, 0.01, 0.01]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {pts.map((pt, i) => (
        <mesh key={i} ref={(m) => { refs.current[i] = m; }} position={[pt.p.x, pt.p.y - size[1] / 2, pt.p.z]}>
          <planeGeometry args={size} />
          <meshStandardMaterial color={pt.c} side={THREE.DoubleSide} emissive={pt.c} emissiveIntensity={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/** Warm flickering flame (gentle, slow, no strobing). */
export function Flame({ position, scale = 1, color = '#ffb347' }: { position: V3; scale?: number; color?: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const m = motionScale();
    const t = clock.elapsedTime * 2.2 + position[0] * 3;
    ref.current.scale.set(1 + Math.sin(t) * 0.06 * m, 1 + Math.sin(t * 1.3) * 0.12 * m, 1 + Math.sin(t) * 0.06 * m);
  });
  return (
    <group position={position} scale={scale}>
      <mesh ref={ref} position={[0, 0.08, 0]}>
        <coneGeometry args={[0.05, 0.16, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} />
      </mesh>
      <mesh position={[0, 0.08, 0]} scale={2.4}>
        <sphereGeometry args={[0.06, 8, 6]} />
        <meshBasicMaterial color={color} transparent opacity={0.14} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Slow back-and-forth moving vehicle/float wrapper. */
export function Mover({ children, y = 0, z = 0, from = -9, to = 9, speed = 0.5 }: { children: React.ReactNode; y?: number; z?: number; from?: number; to?: number; speed?: number }) {
  const ref = useRef<THREE.Group>(null);
  const x = useRef(from);
  useFrame((_, dt) => {
    if (!ref.current) return;
    x.current += dt * speed * motionScale();
    if (x.current > to) x.current = from;
    ref.current.position.set(x.current, y, z);
  });
  return <group ref={ref} position={[from, y, z]}>{children}</group>;
}

export function Steps({ position, count = 3, w = 1, color = '#cfc7e8' }: { position: V3; count?: number; w?: number; color?: string }) {
  return (
    <group position={position}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} position={[0, 0.05 + i * 0.1, -i * 0.12]}>
          <boxGeometry args={[w, 0.1, 0.5 - i * 0.12]} />
          <meshStandardMaterial color={color} roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

export function Cobbles({ y = 0.005, w = 24, d = 14, color = '#4a3f6e', z = -1 }: { y?: number; w?: number; d?: number; color?: string; z?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, z]}>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}
