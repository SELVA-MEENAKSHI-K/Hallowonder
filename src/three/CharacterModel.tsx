import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AnimationKind, Expression, Species } from '@/types';
import { motionScale } from './common';
import { Lantern } from './props';

type V3 = [number, number, number];

export interface CharacterModelProps {
  species: Species;
  color: string;
  accent: string;
  expression?: Expression;
  animation?: AnimationKind;
  costume?: string;
  accessory?: string;
  position?: V3;
  scale?: number;
  rotationY?: number;
  phase?: number;
  onClick?: () => void;
  onHover?: (over: boolean) => void;
  still?: boolean;
}

const EYE = '#2a1b5e';

function GhostBody({ color }: { color: string }) {
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0.02), new THREE.Vector2(0.5, 0.02), new THREE.Vector2(0.6, 0.18), new THREE.Vector2(0.64, 0.5)];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.max(0.001, 0.64 * Math.cos(a)), 0.62 + 0.64 * Math.sin(a)));
    }
    return new THREE.LatheGeometry(pts, 28);
  }, []);
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color={color} roughness={0.55} emissive={color} emissiveIntensity={0.18} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[Math.cos((i / 7) * Math.PI * 2) * 0.48, 0.05, Math.sin((i / 7) * Math.PI * 2) * 0.48]}>
          <sphereGeometry args={[0.17, 10, 8]} />
          <meshStandardMaterial color={color} roughness={0.55} emissive={color} emissiveIntensity={0.18} />
        </mesh>
      ))}
    </group>
  );
}

function Ball({ color, scale = [1, 1, 1], pos = [0, 0.65, 0] as V3, r = 0.6 }: { color: string; scale?: V3; pos?: V3; r?: number }) {
  return (
    <mesh position={pos} scale={scale}>
      <sphereGeometry args={[r, 24, 18]} />
      <meshStandardMaterial color={color} roughness={0.6} emissive={color} emissiveIntensity={0.12} />
    </mesh>
  );
}

function Face({ expression, eyeL, eyeR }: { expression: Expression; eyeL: React.RefObject<THREE.Group>; eyeR: React.RefObject<THREE.Group> }) {
  const big = expression === 'excited' ? 1.25 : 1;
  const closed = expression === 'sleepy';
  const eye = (side: -1 | 1, ref: React.RefObject<THREE.Group>) => {
    const wink = expression === 'silly' && side === 1;
    if (closed || wink) {
      return (
        <group key={side} position={[side * 0.2, 0.06, 0]}>
          <mesh rotation={[0, 0, Math.PI]} scale={[1, 1, 0.5]}>
            <torusGeometry args={[0.07, 0.022, 6, 12, Math.PI]} />
            <meshStandardMaterial color={EYE} />
          </mesh>
        </group>
      );
    }
    return (
      <group key={side} ref={ref} position={[side * 0.2, 0.06, 0]} scale={[1, expression === 'calm' ? 0.65 : 1, 1]}>
        <group scale={[big, big, 1]}>
          <mesh scale={[1, 1.15, 0.5]}>
            <sphereGeometry args={[0.075, 12, 10]} />
            <meshStandardMaterial color={EYE} roughness={0.3} />
          </mesh>
          <mesh position={[0.025, 0.035, 0.04]}>
            <sphereGeometry args={[0.022, 8, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      </group>
    );
  };
  const mouthMat = <meshStandardMaterial color="#5a1b3c" roughness={0.4} />;
  let mouth;
  if (expression === 'excited') {
    mouth = (
      <group position={[0, -0.12, 0.015]}>
        <mesh scale={[1, 0.9, 0.35]}><sphereGeometry args={[0.1, 12, 10]} />{mouthMat}</mesh>
        <mesh position={[0, -0.04, 0.02]} scale={[1, 0.55, 0.4]}><sphereGeometry args={[0.07, 10, 8]} /><meshStandardMaterial color="#ff7bb8" /></mesh>
      </group>
    );
  } else if (expression === 'silly') {
    mouth = (
      <group position={[0, -0.09, 0.015]}>
        <mesh rotation={[0, 0, Math.PI]} scale={[1, 1, 0.5]}><torusGeometry args={[0.11, 0.022, 6, 14, Math.PI]} />{mouthMat}</mesh>
        <mesh position={[0.03, -0.1, 0.0]} scale={[1, 1.3, 0.4]}><sphereGeometry args={[0.05, 10, 8]} /><meshStandardMaterial color="#ff7bb8" /></mesh>
      </group>
    );
  } else if (expression === 'sleepy') {
    mouth = <mesh position={[0, -0.12, 0.015]} scale={[1, 1, 0.35]}><sphereGeometry args={[0.035, 8, 6]} />{mouthMat}</mesh>;
  } else if (expression === 'calm') {
    mouth = <mesh position={[0, -0.07, 0.015]} rotation={[0, 0, Math.PI]} scale={[1, 1, 0.5]}><torusGeometry args={[0.07, 0.018, 6, 12, Math.PI]} />{mouthMat}</mesh>;
  } else {
    mouth = <mesh position={[0, -0.07, 0.015]} rotation={[0, 0, Math.PI]} scale={[1, 1, 0.5]}><torusGeometry args={[0.12, 0.022, 6, 14, Math.PI]} />{mouthMat}</mesh>;
  }
  return (
    <group position={[0, 0.72, 0.585]}>
      {eye(-1, eyeL)}
      {eye(1, eyeR)}
      {mouth}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.34, -0.07, -0.07]} scale={[1, 0.65, 0.3]}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <meshStandardMaterial color="#ff9bb8" transparent opacity={0.75} />
        </mesh>
      ))}
    </group>
  );
}

function Costume({ id, accent }: { id: string; accent: string }) {
  if (id === 'cape')
    return (
      <mesh position={[0, 0.6, -0.42]} rotation={[0.18, 0, 0]}>
        <coneGeometry args={[0.78, 1.05, 14, 1, true]} />
        <meshStandardMaterial color={accent} side={THREE.DoubleSide} roughness={0.7} />
      </mesh>
    );
  if (id === 'scarf')
    return (
      <group position={[0, 0.34, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.55, 0.09, 8, 28]} /><meshStandardMaterial color={accent} roughness={0.8} /></mesh>
        <mesh position={[0.28, -0.25, 0.5]} rotation={[0, 0, 0.1]}><boxGeometry args={[0.16, 0.45, 0.05]} /><meshStandardMaterial color={accent} roughness={0.8} /></mesh>
      </group>
    );
  if (id === 'bowtie')
    return (
      <group position={[0, 0.32, 0.55]}>
        <mesh position={[-0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.09, 0.14, 8]} /><meshStandardMaterial color={accent} /></mesh>
        <mesh position={[0.1, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.09, 0.14, 8]} /><meshStandardMaterial color={accent} /></mesh>
        <mesh><sphereGeometry args={[0.04, 8, 6]} /><meshStandardMaterial color={accent} /></mesh>
      </group>
    );
  if (id === 'tutu')
    return (
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.55, 0.9, 0.22, 24, 1, true]} />
        <meshStandardMaterial color={accent} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    );
  return null;
}

function Accessory({ id, accent, armRef, topY }: { id: string; accent: string; armRef: React.RefObject<THREE.Group>; topY: number }) {
  switch (id) {
    case 'wizard-hat':
      return (
        <group position={[0, topY, 0]} rotation={[0, 0, 0.12]}>
          <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.58, 0.58, 0.05, 20]} /><meshStandardMaterial color={accent} /></mesh>
          <mesh position={[0, 0.42, 0]}><coneGeometry args={[0.38, 0.85, 16]} /><meshStandardMaterial color={accent} roughness={0.6} /></mesh>
          <mesh position={[0, 0.3, 0.3]}><octahedronGeometry args={[0.07, 0]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={0.9} /></mesh>
        </group>
      );
    case 'crown':
      return (
        <group position={[0, topY - 0.02, 0]}>
          <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.3, 0.33, 0.2, 14]} /><meshStandardMaterial color="#ffd24a" emissive="#ffb300" emissiveIntensity={0.45} metalness={0.4} roughness={0.35} /></mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.cos((i / 5) * Math.PI * 2) * 0.28, 0.28, Math.sin((i / 5) * Math.PI * 2) * 0.28]}><coneGeometry args={[0.07, 0.17, 6]} /><meshStandardMaterial color="#ffd24a" emissive="#ffb300" emissiveIntensity={0.45} /></mesh>
          ))}
        </group>
      );
    case 'flower-crown':
      return (
        <group position={[0, topY - 0.08, 0]}>
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[Math.cos((i / 9) * Math.PI * 2) * 0.4, 0.04, Math.sin((i / 9) * Math.PI * 2) * 0.4]}>
              <sphereGeometry args={[0.075, 8, 6]} />
              <meshStandardMaterial color={['#ff9bd8', '#ffffff', '#ffd24a'][i % 3]} emissive={['#ff9bd8', '#ffffff', '#ffd24a'][i % 3]} emissiveIntensity={0.3} />
            </mesh>
          ))}
        </group>
      );
    case 'party-hat':
      return (
        <group position={[0.1, topY - 0.02, 0]} rotation={[0, 0, -0.2]}>
          <mesh position={[0, 0.3, 0]}><coneGeometry args={[0.26, 0.6, 14]} /><meshStandardMaterial color={accent} /></mesh>
          <mesh position={[0, 0.62, 0]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={0.6} /></mesh>
          {[0.12, 0.28, 0.44].map((y, i) => (
            <mesh key={i} position={[0, y, 0]}><torusGeometry args={[0.22 - y * 0.35, 0.02, 6, 16]} /><meshStandardMaterial color="#ffffff" /></mesh>
          ))}
        </group>
      );
    case 'glasses':
      return (
        <group position={[0, 0.78, 0.6]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.2, 0, 0]}><torusGeometry args={[0.1, 0.018, 6, 16]} /><meshStandardMaterial color="#33295e" /></mesh>
          ))}
          <mesh><boxGeometry args={[0.12, 0.02, 0.02]} /><meshStandardMaterial color="#33295e" /></mesh>
        </group>
      );
    case 'lantern':
      return <Lantern position={[-0.8, 0.35, 0.25]} scale={0.8} hang={false} />;
    case 'wand':
      return (
        <group ref={undefined} position={[0.72, 0.55, 0.3]} rotation={[0.3, 0, -0.5]}>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.016, 0.016, 0.7, 6]} /><meshStandardMaterial color="#7a4a2a" /></mesh>
          <mesh position={[0, 0.58, 0]}><octahedronGeometry args={[0.1, 0]} /><meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={1.2} /></mesh>
          <mesh position={[0, 0.58, 0]} scale={1.8}><sphereGeometry args={[0.1, 8, 6]} /><meshBasicMaterial color="#ffd24a" transparent opacity={0.15} depthWrite={false} /></mesh>
        </group>
      );
    default:
      void armRef;
      return null;
  }
}

/** A fully procedural friendly character used across HappyHaunts, Families, Studio, Festival and destination scenes. */
export function CharacterModel({ species, color, accent, expression = 'happy', animation = 'float', costume = 'none', accessory = 'none', position = [0, 0, 0], scale = 1, rotationY = 0, phase = 0, onClick, onHover, still }: CharacterModelProps) {
  const root = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const eyeL = useRef<THREE.Group>(null);
  const eyeR = useRef<THREE.Group>(null);
  const wingL = useRef<THREE.Mesh>(null);
  const wingR = useRef<THREE.Mesh>(null);
  const tail = useRef<THREE.Group>(null);
  const blinkAt = useRef(2 + Math.random() * 3);
  const hop = useRef(-10);
  const hopReq = useRef(false);
  const hovered = useRef(false);

  useFrame(({ clock }) => {
    const g = root.current;
    if (!g) return;
    const m = still ? 0 : motionScale();
    const t = clock.elapsedTime + phase;
    let y = 0, rz = 0, ry = rotationY, sy = 1;
    let aR = 0.55, aL = -0.55;
    if (hopReq.current) {
      hop.current = clock.elapsedTime;
      hopReq.current = false;
    }
    const hopT = clock.elapsedTime - hop.current;
    switch (animation) {
      case 'wave':
        y = (Math.sin(t * 1.4) * 0.07 + 0.07) * m;
        aR = 0.55 + (2.0 + Math.sin(t * 7) * 0.4 - 0.55) * m;
        break;
      case 'dance':
        y = Math.abs(Math.sin(t * 3)) * 0.14 * m;
        rz = Math.sin(t * 3) * 0.12 * m;
        ry = rotationY + Math.sin(t * 1.5) * 0.45 * m;
        aR = 0.55 + (1.6 + Math.sin(t * 6) * 0.5 - 0.55) * m;
        aL = -0.55 - (1.6 + Math.sin(t * 6 + 1.5) * 0.5 - 0.55) * m;
        break;
      case 'bounce': {
        const k = Math.abs(Math.sin(t * 3.2));
        y = k * 0.38 * m;
        sy = 1 + (0.1 * (1 - k) - 0.04) * m;
        aR = 0.55 + k * 0.9 * m;
        aL = -0.55 - k * 0.9 * m;
        break;
      }
      default:
        y = (Math.sin(t * 1.3) * 0.1 + 0.1) * m;
        aR = 0.55 + Math.sin(t * 1.3) * 0.15 * m;
        aL = -0.55 - Math.sin(t * 1.3 + 1) * 0.15 * m;
    }
    if (hovered.current && !still) aR = 0.55 + (2.1 + Math.sin(t * 9) * 0.4 - 0.55) * m;
    if (hopT < 0.6) y += Math.sin((hopT / 0.6) * Math.PI) * 0.5 * (still ? 0 : 1);
    g.position.y = position[1] + y;
    g.rotation.set(0, ry, rz);
    g.scale.set(scale, scale * sy, scale);
    if (armR.current) armR.current.rotation.z = aR;
    if (armL.current) armL.current.rotation.z = aL;
    if (wingL.current && wingR.current) {
      const f = Math.sin(t * 6) * 0.35 * m;
      wingL.current.rotation.z = 0.5 + f;
      wingR.current.rotation.z = -0.5 - f;
    }
    if (tail.current) tail.current.rotation.y = Math.sin(t * 2.4) * 0.5 * m;
    // blinking
    const clockT = clock.elapsedTime;
    const closed = clockT > blinkAt.current && clockT < blinkAt.current + 0.13;
    if (clockT > blinkAt.current + 0.13) blinkAt.current = clockT + 2.5 + Math.random() * 3;
    const s = closed ? 0.1 : 1;
    const base = expression === 'calm' ? 0.65 : 1;
    if (eyeL.current) eyeL.current.scale.y = base * s;
    if (eyeR.current) eyeR.current.scale.y = base * s;
  });

  const topY = species === 'cloud' ? 1.2 : species === 'pumpkin' ? 1.1 : 1.22;
  return (
    <group
      position={[position[0], 0, position[2]]}
      onClick={(e) => { e.stopPropagation(); hopReq.current = true; onClick?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); hovered.current = true; onHover?.(true); if (onClick) document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { hovered.current = false; onHover?.(false); document.body.style.cursor = ''; }}
    >
      <group ref={root} position={[0, position[1], 0]}>
        {/* Body by species */}
        {species === 'ghost' && <GhostBody color={color} />}
        {species === 'pumpkin' && (
          <group>
            {Array.from({ length: 5 }, (_, i) => (
              <mesh key={i} position={[0, 0.62, 0]} rotation={[0, (i / 5) * Math.PI, 0]} scale={[0.62, 0.95, 1]}>
                <sphereGeometry args={[0.65, 14, 12]} />
                <meshStandardMaterial color={color} roughness={0.6} emissive={color} emissiveIntensity={0.15} />
              </mesh>
            ))}
            <mesh position={[0, 1.28, 0]} rotation={[0, 0, 0.15]}><cylinderGeometry args={[0.07, 0.11, 0.25, 8]} /><meshStandardMaterial color="#6fcf97" /></mesh>
          </group>
        )}
        {species === 'bat' && (
          <group>
            <Ball color={color} />
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position={[s * 0.32, 1.3, 0]} rotation={[0, 0, -s * 0.25]}><coneGeometry args={[0.15, 0.4, 4]} /><meshStandardMaterial color={color} /></mesh>
                <mesh position={[s * 0.32, 1.28, 0.03]} rotation={[0, 0, -s * 0.25]} scale={0.6}><coneGeometry args={[0.15, 0.4, 4]} /><meshStandardMaterial color="#ff9bb8" /></mesh>
              </group>
            ))}
            <mesh ref={wingL} position={[-0.78, 0.75, -0.1]} rotation={[0, 0, 0.5]} scale={[0.5, 0.3, 0.05]}><sphereGeometry args={[0.7, 12, 8]} /><meshStandardMaterial color={accent} roughness={0.8} /></mesh>
            <mesh ref={wingR} position={[0.78, 0.75, -0.1]} rotation={[0, 0, -0.5]} scale={[0.5, 0.3, 0.05]}><sphereGeometry args={[0.7, 12, 8]} /><meshStandardMaterial color={accent} roughness={0.8} /></mesh>
          </group>
        )}
        {species === 'cat' && (
          <group>
            <Ball color={color} scale={[1.05, 1, 1]} />
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position={[s * 0.38, 1.18, 0]} rotation={[0, 0, -s * 0.3]}><coneGeometry args={[0.2, 0.36, 4]} /><meshStandardMaterial color={color} /></mesh>
                <mesh position={[s * 0.38, 1.17, 0.04]} rotation={[0, 0, -s * 0.3]} scale={0.6}><coneGeometry args={[0.2, 0.36, 4]} /><meshStandardMaterial color="#ff9bb8" /></mesh>
                {[0, 1, 2].map((w) => (
                  <mesh key={w} position={[s * 0.62, 0.62 + (w - 1) * 0.06, 0.4]} rotation={[0, s * 1.2, s * (w - 1) * 0.3 + Math.PI / 2]}><cylinderGeometry args={[0.006, 0.006, 0.3, 4]} /><meshStandardMaterial color="#444" /></mesh>
                ))}
              </group>
            ))}
            <group ref={tail} position={[0, 0.3, -0.55]}>
              <mesh position={[0.2, 0.2, -0.15]} rotation={[0.3, 0.2, -0.8]}><capsuleGeometry args={[0.07, 0.6, 4, 8]} /><meshStandardMaterial color={accent} /></mesh>
            </group>
          </group>
        )}
        {species === 'cloud' && (
          <group>
            <Ball color={color} r={0.58} />
            {[[-0.5, 0.45, 0, 0.38], [0.5, 0.45, 0, 0.4], [-0.3, 1.05, 0, 0.36], [0.28, 1.1, 0, 0.4], [0, 0.2, -0.1, 0.45]].map(([x, y, z, r], i) => (
              <Ball key={i} color={color} pos={[x, y, z]} r={r} />
            ))}
          </group>
        )}
        {species === 'dragon' && (
          <group>
            <Ball color={color} />
            <mesh position={[0, 0.5, 0.35]} scale={[0.75, 0.8, 0.5]}><sphereGeometry args={[0.55, 14, 10]} /><meshStandardMaterial color="#fff2c0" roughness={0.7} /></mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.3, 1.25, 0]} rotation={[0, 0, -s * 0.35]}><coneGeometry args={[0.09, 0.32, 6]} /><meshStandardMaterial color={accent} /></mesh>
            ))}
            <mesh ref={wingL} position={[-0.7, 0.9, -0.25]} rotation={[0, 0, 0.5]} scale={[0.45, 0.35, 0.05]}><sphereGeometry args={[0.7, 12, 8]} /><meshStandardMaterial color={accent} roughness={0.8} /></mesh>
            <mesh ref={wingR} position={[0.7, 0.9, -0.25]} rotation={[0, 0, -0.5]} scale={[0.45, 0.35, 0.05]}><sphereGeometry args={[0.7, 12, 8]} /><meshStandardMaterial color={accent} roughness={0.8} /></mesh>
            <group ref={tail} position={[0, 0.25, -0.5]}>
              <mesh position={[0, 0, -0.3]} rotation={[Math.PI / 2 + 0.3, 0, 0]}><coneGeometry args={[0.16, 0.7, 8]} /><meshStandardMaterial color={color} /></mesh>
            </group>
          </group>
        )}

        {/* Arms */}
        <group ref={armL} position={[-0.6, 0.55, 0.12]}>
          <mesh position={[0, -0.14, 0]}><capsuleGeometry args={[0.075, 0.2, 4, 8]} /><meshStandardMaterial color={species === 'cat' || species === 'dragon' ? color : color} roughness={0.6} emissive={color} emissiveIntensity={0.1} /></mesh>
        </group>
        <group ref={armR} position={[0.6, 0.55, 0.12]}>
          <mesh position={[0, -0.14, 0]}><capsuleGeometry args={[0.075, 0.2, 4, 8]} /><meshStandardMaterial color={color} roughness={0.6} emissive={color} emissiveIntensity={0.1} /></mesh>
        </group>

        <Face expression={expression} eyeL={eyeL} eyeR={eyeR} />
        <Costume id={costume} accent={accent} />
        <Accessory id={accessory} accent={accent} armRef={armR} topY={topY} />
      </group>
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} scale={scale}>
        <circleGeometry args={[0.6, 20]} />
        <meshBasicMaterial color="#1c1450" transparent opacity={0.22} depthWrite={false} />
      </mesh>
    </group>
  );
}
