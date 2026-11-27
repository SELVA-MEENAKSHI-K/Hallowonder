import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Bob, motionScale, Spin } from './common';
import { seeded } from '@/lib/id';

type V3 = [number, number, number];

/* ------------------------------------------------------------------ */
/* Pumpkin (ribbed, friendly glowing face)                             */
/* ------------------------------------------------------------------ */
export type PumpkinFace = 'smile' | 'grin' | 'happy-eyes' | 'star-eyes' | 'sleepy' | 'silly' | 'none';

export function Pumpkin({ position = [0, 0, 0], scale = 1, color = '#ff8a1f', face = 'smile', shape = 'round', rotationY = 0, glow = 0.6, stemColor = '#6fcf97' }: { position?: V3; scale?: number; color?: string; face?: PumpkinFace | string; shape?: string; rotationY?: number; glow?: number; stemColor?: string }) {
  const sx = shape === 'wide' ? 1.25 : shape === 'tall' ? 0.9 : 1;
  const sy = shape === 'tall' ? 1.25 : shape === 'wide' ? 0.8 : 0.95;
  const ribs = shape === 'lumpy' ? 7 : 5;
  const face3 = <PumpkinFaceMesh face={face} glow={glow} />;
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      <group scale={[sx, sy, sx]}>
        {Array.from({ length: ribs }, (_, i) => (
          <mesh key={i} rotation={[0, (i / ribs) * Math.PI, 0]} scale={[0.62, 1, 1]}>
            <sphereGeometry args={[0.62, 14, 12]} />
            <meshStandardMaterial color={color} roughness={0.6} emissive={color} emissiveIntensity={0.12} />
          </mesh>
        ))}
        <mesh position={[0, 0.62, 0]} rotation={[0, 0, 0.15]}>
          <cylinderGeometry args={[0.07, 0.11, 0.25, 8]} />
          <meshStandardMaterial color={stemColor} roughness={0.8} />
        </mesh>
        <mesh position={[0.1, 0.72, 0]} rotation={[0, 0, -0.8]}>
          <torusGeometry args={[0.1, 0.025, 6, 10, Math.PI * 1.3]} />
          <meshStandardMaterial color="#4fb37a" />
        </mesh>
        <group position={[0, 0, 0.5]}>{face3}</group>
      </group>
    </group>
  );
}

function PumpkinFaceMesh({ face, glow }: { face: string; glow: number }) {
  if (face === 'none') return null;
  const mat = <meshStandardMaterial color="#fff2a8" emissive="#ffd24a" emissiveIntensity={glow * 2.2} />;
  const eyes = face === 'sleepy' ? (
    <>
      <mesh position={[-0.2, 0.12, 0]} scale={[1, 0.25, 0.4]}><sphereGeometry args={[0.1, 10, 8]} />{mat}</mesh>
      <mesh position={[0.2, 0.12, 0]} scale={[1, 0.25, 0.4]}><sphereGeometry args={[0.1, 10, 8]} />{mat}</mesh>
    </>
  ) : face === 'star-eyes' ? (
    <>
      <mesh position={[-0.2, 0.12, 0]} rotation={[0, 0, 0.3]}><octahedronGeometry args={[0.11, 0]} />{mat}</mesh>
      <mesh position={[0.2, 0.12, 0]} rotation={[0, 0, 0.3]}><octahedronGeometry args={[0.11, 0]} />{mat}</mesh>
    </>
  ) : face === 'happy-eyes' ? (
    <>
      <mesh position={[-0.2, 0.12, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.08, 0.03, 6, 10, Math.PI]} />{mat}</mesh>
      <mesh position={[0.2, 0.12, 0]}><torusGeometry args={[0.08, 0.03, 6, 10, Math.PI]} />{mat}</mesh>
    </>
  ) : (
    <>
      <mesh position={[-0.2, 0.12, 0]} scale={[1, 1.2, 0.4]}><sphereGeometry args={[0.09, 10, 8]} />{mat}</mesh>
      <mesh position={[0.2, 0.12, 0]} scale={[1, 1.2, 0.4]}><sphereGeometry args={[0.09, 10, 8]} />{mat}</mesh>
    </>
  );
  const mouth = face === 'grin' ? (
    <group position={[0, -0.12, 0]}>
      <mesh rotation={[0, 0, Math.PI]} scale={[1.3, 1, 0.4]}><torusGeometry args={[0.2, 0.045, 6, 14, Math.PI]} />{mat}</mesh>
      <mesh position={[-0.1, -0.02, 0]} scale={[1, 1, 0.4]}><boxGeometry args={[0.07, 0.07, 0.05]} />{mat}</mesh>
      <mesh position={[0.1, -0.02, 0]} scale={[1, 1, 0.4]}><boxGeometry args={[0.07, 0.07, 0.05]} />{mat}</mesh>
    </group>
  ) : face === 'silly' ? (
    <group position={[0, -0.1, 0]}>
      <mesh rotation={[0, 0, Math.PI]} scale={[1, 1, 0.4]}><torusGeometry args={[0.17, 0.04, 6, 14, Math.PI]} />{mat}</mesh>
      <mesh position={[0.05, -0.2, 0]} scale={[1, 1.2, 0.4]}><sphereGeometry args={[0.07, 10, 8]} /><meshStandardMaterial color="#ff7bb8" emissive="#ff7bb8" emissiveIntensity={0.5} /></mesh>
    </group>
  ) : face === 'sleepy' ? (
    <mesh position={[0, -0.18, 0]} rotation={[0, 0, Math.PI]} scale={[1, 1, 0.4]}><torusGeometry args={[0.1, 0.035, 6, 12, Math.PI]} />{mat}</mesh>
  ) : (
    <mesh position={[0, -0.08, 0]} rotation={[0, 0, Math.PI]} scale={[1.2, 1, 0.4]}><torusGeometry args={[0.2, 0.04, 6, 14, Math.PI]} />{mat}</mesh>
  );
  return <>{eyes}{mouth}</>;
}

/* ------------------------------------------------------------------ */
/* Lantern                                                             */
/* ------------------------------------------------------------------ */
export function Lantern({ position = [0, 0, 0], scale = 1, color = '#ffb35c', hang = false, phase = 0 }: { position?: V3; scale?: number; color?: string; hang?: boolean; phase?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 1.1 + phase) * 0.06 * motionScale();
  });
  return (
    <group position={position} scale={scale}>
      <group ref={ref}>
        {hang && (
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.6, 5]} />
            <meshStandardMaterial color="#5a4a8a" />
          </mesh>
        )}
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.07, 0.1, 0.05, 8]} />
          <meshStandardMaterial color="#5a3d1a" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.2, 14, 12]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} transparent opacity={0.92} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.1, 0.07, 0.05, 8]} />
          <meshStandardMaterial color="#5a3d1a" />
        </mesh>
        <mesh scale={1.7}>
          <sphereGeometry args={[0.2, 10, 8]} />
          <meshBasicMaterial color={color} transparent opacity={0.12} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Cloud                                                               */
/* ------------------------------------------------------------------ */
export function Cloud({ position = [0, 0, 0], scale = 1, color = '#ffffff', drift = 0.2, range = 3, seed = 1, opacity = 0.95 }: { position?: V3; scale?: number; color?: string; drift?: number; range?: number; seed?: number; opacity?: number }) {
  const ref = useRef<THREE.Group>(null);
  const puffs = useMemo(() => {
    const r = seeded(seed * 77);
    return Array.from({ length: 5 }, (_, i) => ({ x: (i - 2) * 0.45 + r() * 0.2, y: Math.sin(i * 1.3) * 0.12 + r() * 0.1, s: 0.38 + r() * 0.22 }));
  }, [seed]);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.x = position[0] + Math.sin(clock.elapsedTime * drift * 0.4 + seed) * range * motionScale();
  });
  return (
    <group ref={ref} position={position} scale={scale}>
      {puffs.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, 0]}>
          <sphereGeometry args={[p.s, 12, 10]} />
          <meshStandardMaterial color={color} roughness={1} emissive={color} emissiveIntensity={0.25} transparent opacity={opacity} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Butterfly                                                           */
/* ------------------------------------------------------------------ */
export function Butterfly({ center = [0, 2, 0], radius = 2, color = '#ffb3d1', speed = 0.6, phase = 0 }: { center?: V3; radius?: number; color?: string; speed?: number; phase?: number }) {
  const g = useRef<THREE.Group>(null);
  const l = useRef<THREE.Mesh>(null);
  const r = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!g.current || !l.current || !r.current) return;
    const m = motionScale();
    const t = clock.elapsedTime * speed + phase;
    const x = Math.cos(t) * radius * (0.6 + 0.4 * m);
    const z = Math.sin(t * 1.3) * radius * 0.7 * (0.6 + 0.4 * m);
    g.current.position.set(center[0] + x, center[1] + Math.sin(t * 2.1) * 0.4 * m, center[2] + z);
    g.current.rotation.y = -t * 1.3 + Math.PI / 2;
    const flap = Math.sin(clock.elapsedTime * 14 + phase) * (0.5 + 0.4 * m);
    l.current.rotation.y = flap;
    r.current.rotation.y = -flap;
  });
  return (
    <group ref={g}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.025, 0.14, 3, 6]} />
        <meshStandardMaterial color="#3a2a6c" />
      </mesh>
      <mesh ref={l} position={[-0.0, 0, 0]} rotation={[0, 0, 0]}>
        <planeGeometry args={[0.28, 0.2]} />
        <meshStandardMaterial color={color} side={THREE.DoubleSide} emissive={color} emissiveIntensity={0.5} />
      </mesh>
      <mesh ref={r} rotation={[0, 0, 0]}>
        <planeGeometry args={[0.28, 0.2]} />
        <meshStandardMaterial color={color} side={THREE.DoubleSide} emissive={color} emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Magic tree                                                          */
/* ------------------------------------------------------------------ */
export function MagicTree({ position = [0, 0, 0], scale = 1, leaf = '#8fe3c0', trunk = '#7a4a2a', glow = 0.35, kind = 'round' }: { position?: V3; scale?: number; leaf?: string; trunk?: string; glow?: number; kind?: 'round' | 'cone' | 'ginkgo' }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.1, 0.16, 1, 8]} />
        <meshStandardMaterial color={trunk} roughness={0.9} />
      </mesh>
      {kind === 'cone' ? (
        <>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 1.1 + i * 0.5, 0]}>
              <coneGeometry args={[0.75 - i * 0.18, 0.9, 9]} />
              <meshStandardMaterial color={leaf} roughness={0.8} emissive={leaf} emissiveIntensity={glow * 0.5} />
            </mesh>
          ))}
        </>
      ) : (
        <>
          <mesh position={[0, 1.4, 0]}><sphereGeometry args={[0.7, 14, 12]} /><meshStandardMaterial color={leaf} roughness={0.8} emissive={leaf} emissiveIntensity={glow} /></mesh>
          <mesh position={[-0.45, 1.15, 0.1]}><sphereGeometry args={[0.45, 12, 10]} /><meshStandardMaterial color={leaf} roughness={0.8} emissive={leaf} emissiveIntensity={glow} /></mesh>
          <mesh position={[0.45, 1.2, -0.1]}><sphereGeometry args={[0.48, 12, 10]} /><meshStandardMaterial color={leaf} roughness={0.8} emissive={leaf} emissiveIntensity={glow} /></mesh>
        </>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Floating island                                                     */
/* ------------------------------------------------------------------ */
export function FloatingIsland({ position = [0, 0, 0], scale = 1, grass = '#8fe3c0', rock = '#8a7fb8', children, bob = true, phase = 0 }: { position?: V3; scale?: number; grass?: string; rock?: string; children?: React.ReactNode; bob?: boolean; phase?: number }) {
  const body = (
    <group scale={scale}>
      <mesh position={[0, -0.55, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[1.35, 1.4, 9]} />
        <meshStandardMaterial color={rock} roughness={1} flatShading />
      </mesh>
      <mesh>
        <cylinderGeometry args={[1.45, 1.35, 0.25, 18]} />
        <meshStandardMaterial color={grass} roughness={0.9} emissive={grass} emissiveIntensity={0.12} />
      </mesh>
      <group position={[0, 0.13, 0]}>{children}</group>
    </group>
  );
  return bob ? (
    <Bob position={position} amp={0.18} speed={0.7} phase={phase}>{body}</Bob>
  ) : (
    <group position={position}>{body}</group>
  );
}

/* ------------------------------------------------------------------ */
/* Fantasy house                                                       */
/* ------------------------------------------------------------------ */
export function FantasyHouse({ position = [0, 0, 0], scale = 1, wall = '#ffb35c', roof = '#7c4dff', style = 'cottage', rotationY = 0, lit = true, door = '#7a4a2a' }: { position?: V3; scale?: number; wall?: string; roof?: string; style?: string; rotationY?: number; lit?: boolean; door?: string }) {
  const win = lit ? '#ffe58a' : '#8a7fb8';
  const winMat = <meshStandardMaterial color={win} emissive={win} emissiveIntensity={lit ? 1.4 : 0.1} />;
  if (style === 'tower' || style === 'moon-tower') {
    return (
      <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
        <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.5, 0.58, 1.8, 12]} /><meshStandardMaterial color={wall} roughness={0.8} /></mesh>
        <mesh position={[0, 2.25, 0]}><coneGeometry args={[0.7, 1.0, 12]} /><meshStandardMaterial color={roof} roughness={0.7} /></mesh>
        <mesh position={[0, 1.2, 0.5]}><boxGeometry args={[0.22, 0.32, 0.06]} />{winMat}</mesh>
        <mesh position={[0, 0.3, 0.57]}><boxGeometry args={[0.3, 0.55, 0.06]} /><meshStandardMaterial color={door} /></mesh>
        <mesh position={[0, 2.85, 0]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={1} /></mesh>
      </group>
    );
  }
  if (style === 'cloud-house' || style === 'cloud-cabin') {
    return (
      <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
        {[[-0.5, 0, 0, 0.55], [0.5, 0, 0, 0.5], [0, 0.35, 0, 0.6], [0, -0.05, 0.3, 0.5]].map(([x, y, z, s], i) => (
          <mesh key={i} position={[x, y + 0.45, z]}><sphereGeometry args={[s, 12, 10]} /><meshStandardMaterial color={wall} roughness={1} emissive={wall} emissiveIntensity={0.2} /></mesh>
        ))}
        <mesh position={[0, 0.55, 0.6]}><boxGeometry args={[0.32, 0.4, 0.06]} />{winMat}</mesh>
        <mesh position={[0, 1.15, 0]}><coneGeometry args={[0.55, 0.5, 10]} /><meshStandardMaterial color={roof} /></mesh>
      </group>
    );
  }
  if (style === 'mushroom' || style === 'mushroom-home') {
    return (
      <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.38, 0.46, 1, 12]} /><meshStandardMaterial color={wall} roughness={0.9} /></mesh>
        <mesh position={[0, 1.2, 0]} scale={[1, 0.65, 1]}><sphereGeometry args={[0.95, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={roof} roughness={0.7} /></mesh>
        {[[-0.4, 1.45, 0.4], [0.35, 1.55, 0.3], [0, 1.75, -0.2]].map((p, i) => (
          <mesh key={i} position={p as V3}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color="#fff" /></mesh>
        ))}
        <mesh position={[0, 0.3, 0.42]}><boxGeometry args={[0.28, 0.5, 0.06]} /><meshStandardMaterial color={door} /></mesh>
        <mesh position={[0.2, 0.75, 0.4]}><boxGeometry args={[0.16, 0.16, 0.06]} />{winMat}</mesh>
      </group>
    );
  }
  // cottage / pumpkin-cottage
  const pumpkinStyle = style === 'pumpkin-cottage';
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      {pumpkinStyle ? (
        <mesh position={[0, 0.6, 0]} scale={[1.3, 1, 1.2]}><sphereGeometry args={[0.7, 16, 12]} /><meshStandardMaterial color={wall} roughness={0.7} /></mesh>
      ) : (
        <mesh position={[0, 0.5, 0]}><boxGeometry args={[1.3, 1, 1.1]} /><meshStandardMaterial color={wall} roughness={0.8} /></mesh>
      )}
      {!pumpkinStyle && (
        <mesh position={[0, 1.3, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 0.95]}><boxGeometry args={[0.95, 0.95, 1.25]} /><meshStandardMaterial color={roof} roughness={0.7} /></mesh>
      )}
      {pumpkinStyle && (
        <mesh position={[0, 1.35, 0]}><cylinderGeometry args={[0.07, 0.1, 0.3, 8]} /><meshStandardMaterial color="#6fcf97" /></mesh>
      )}
      <mesh position={[0, 0.32, pumpkinStyle ? 0.78 : 0.56]}><boxGeometry args={[0.3, 0.55, 0.06]} /><meshStandardMaterial color={door} /></mesh>
      <mesh position={[-0.42, 0.62, pumpkinStyle ? 0.66 : 0.56]}><boxGeometry args={[0.24, 0.24, 0.06]} />{winMat}</mesh>
      <mesh position={[0.42, 0.62, pumpkinStyle ? 0.66 : 0.56]}><boxGeometry args={[0.24, 0.24, 0.06]} />{winMat}</mesh>
      <mesh position={[0.4, 1.55, -0.2]}><boxGeometry args={[0.18, 0.4, 0.18]} /><meshStandardMaterial color="#8a6a5a" /></mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Portal                                                              */
/* ------------------------------------------------------------------ */
export function Portal({ position = [0, 0, 0], scale = 1, color = '#ffd24a', inner = '#7c4dff', hovered = false, onClick, onPointerOver, onPointerOut }: { position?: V3; scale?: number; color?: string; inner?: string; hovered?: boolean; onClick?: () => void; onPointerOver?: () => void; onPointerOut?: () => void }) {
  const swirl = useRef<THREE.Group>(null);
  const grp = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    const m = motionScale();
    if (swirl.current) swirl.current.rotation.z += dt * 0.9 * m;
    if (grp.current) {
      const target = hovered ? 1.08 : 1;
      grp.current.scale.setScalar(THREE.MathUtils.lerp(grp.current.scale.x, target * scale, 0.1));
      grp.current.position.y = position[1] + Math.sin(clock.elapsedTime * 1.2) * 0.06 * m;
    }
  });
  return (
    <group
      ref={grp}
      position={position}
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); onPointerOver?.(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { onPointerOut?.(); document.body.style.cursor = ''; }}
    >
      <mesh>
        <torusGeometry args={[1, 0.12, 14, 40]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={hovered ? 1.8 : 1.1} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <circleGeometry args={[0.96, 40]} />
        <meshBasicMaterial color={inner} transparent opacity={0.85} />
      </mesh>
      <group ref={swirl} position={[0, 0, 0.01]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} rotation={[0, 0, (i / 6) * Math.PI * 2]} position={[0, 0, 0]}>
            <torusGeometry args={[0.2 + i * 0.12, 0.025, 6, 30, Math.PI * 1.2]} />
            <meshBasicMaterial color={i % 2 ? '#ffb3d1' : '#ffffff'} transparent opacity={0.8} />
          </mesh>
        ))}
      </group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.15, -0.8, 0]}>
          <cylinderGeometry args={[0.14, 0.18, 0.5, 8]} />
          <meshStandardMaterial color="#a794e6" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Small decor                                                         */
/* ------------------------------------------------------------------ */
export function Flower({ position = [0, 0, 0], color = '#ffb3d1', scale = 1, glow = 0.4 }: { position?: V3; color?: string; scale?: number; glow?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.012, 0.015, 0.4, 5]} /><meshStandardMaterial color="#4fb37a" /></mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 0.07, 0.42, Math.sin((i / 6) * Math.PI * 2) * 0.07]}>
          <sphereGeometry args={[0.055, 8, 6]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} />
        </mesh>
      ))}
      <mesh position={[0, 0.43, 0]}><sphereGeometry args={[0.045, 8, 6]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={0.6} /></mesh>
    </group>
  );
}

export function Mushroom({ position = [0, 0, 0], scale = 1, cap = '#ff7bb8' }: { position?: V3; scale?: number; cap?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.18, 0]}><cylinderGeometry args={[0.08, 0.11, 0.36, 8]} /><meshStandardMaterial color="#fff4e0" /></mesh>
      <mesh position={[0, 0.38, 0]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={cap} emissive={cap} emissiveIntensity={0.25} /></mesh>
    </group>
  );
}

export function Moon({ position = [0, 0, 0], scale = 1, color = '#fff6c8' }: { position?: V3; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh><sphereGeometry args={[1, 24, 18]} /><meshBasicMaterial color={color} /></mesh>
      <mesh scale={1.35}><sphereGeometry args={[1, 18, 14]} /><meshBasicMaterial color={color} transparent opacity={0.14} depthWrite={false} /></mesh>
      <mesh scale={1.8}><sphereGeometry args={[1, 18, 14]} /><meshBasicMaterial color={color} transparent opacity={0.07} depthWrite={false} /></mesh>
    </group>
  );
}

export function Ground({ color = '#ffb35c', size = 30, y = 0, radius }: { color?: string; size?: number; y?: number; radius?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
      {radius ? <circleGeometry args={[radius, 48]} /> : <planeGeometry args={[size, size]} />}
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

/** Falling leaves. Cheap instanced-ish particles using individual small meshes. */
export function FallingLeaves({ count = 24, area = 10, height = 6, color = '#ff8a1f', colors, seed = 3 }: { count?: number; area?: number; height?: number; color?: string; colors?: string[]; seed?: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const data = useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: count }, () => ({ x: (r() - 0.5) * area, y: r() * height, z: (r() - 0.5) * area * 0.7, s: 0.8 + r() * 0.8, p: r() * 6, c: colors ? colors[Math.floor(r() * colors.length)] : color }));
  }, [count, area, height, seed, color, colors]);
  useFrame(({ clock }, dt) => {
    const m = motionScale();
    data.forEach((d, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      d.y -= dt * 0.35 * d.s * m;
      if (d.y < 0) d.y = height;
      mesh.position.set(d.x + Math.sin(clock.elapsedTime * 0.7 + d.p) * 0.4 * m, d.y, d.z);
      mesh.rotation.set(clock.elapsedTime * d.s * m + d.p, clock.elapsedTime * 0.6 * m, 0);
    });
  });
  return (
    <group>
      {data.map((d, i) => (
        <mesh key={i} ref={(m) => { refs.current[i] = m; }} position={[d.x, d.y, d.z]} scale={0.12 * d.s}>
          <circleGeometry args={[1, 5]} />
          <meshBasicMaterial color={d.c} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/** Ring of lamps / lanterns that can be placed along a path. */
export function StreetLamp({ position = [0, 0, 0], scale = 1, color = '#ffd9a8' }: { position?: V3; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.04, 0.06, 1.8, 8]} /><meshStandardMaterial color="#33295e" /></mesh>
      <mesh position={[0, 1.85, 0]}><sphereGeometry args={[0.18, 12, 10]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} /></mesh>
      <mesh position={[0, 1.85, 0]} scale={2.2}><sphereGeometry args={[0.18, 10, 8]} /><meshBasicMaterial color={color} transparent opacity={0.1} depthWrite={false} /></mesh>
      <mesh position={[0, 2.05, 0]}><coneGeometry args={[0.2, 0.15, 8]} /><meshStandardMaterial color="#33295e" /></mesh>
    </group>
  );
}

export { Bob, Spin };
