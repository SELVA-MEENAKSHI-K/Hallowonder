import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Stars, Sparkles } from '@react-three/drei';
import { festivalAudio } from '@/services/audio/festivalEngine';
import { FestivalCreature, festivalMat } from '@/three/FestivalCreature';
import { motionScale } from '@/three/common';
import { canvasTex, Halo } from './Effects';
import { JackPumpkin, Bulbs, catenary, lanternGeo } from './Props';
import { LAYOUT } from '../layout';

/**
 * Shared world dressing for the whole festival: sky, ground, decorative stone paths, glowing flora,
 * the castle backdrop, floating lanterns and flying creatures. Mounted once at the festival root (not
 * per-area), consistent with the source's single `<World>`. Ported from
 * `happyhaunts-source/src/world/World.jsx`, split into named exports per coding standards.
 *
 * `low` (from `useQuality()` at the call site) reduces lantern/sparkle counts, mirroring the source's
 * own `mobile`-detected reduction (PF1/PF4).
 */

const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const nearArea = (x: number, z: number, pad: number) =>
  Object.values(LAYOUT).some((a) => Math.hypot(x - a.pos[0], z - a.pos[2]) < a.r + pad);

export function Sky() {
  const m = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { t: { value: 0 }, k: { value: 0 } },
        vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec3 d; uniform float t; uniform float k;
      void main(){ float h = clamp(d.y,0.,1.);
        vec3 c = mix(vec3(.30,.09,.40), vec3(.09,.055,.28), smoothstep(0.,.28,h));
        c = mix(c, vec3(.015,.015,.09), smoothstep(.25,.85,h));
        float a = atan(d.x,d.z);
        float w = sin(a*3.+t*.12)*.06 + sin(a*7.-t*.2)*.025;
        float q1 = (d.y-.3-w)*14.; float q2 = (d.y-.43+w*1.4)*17.; float band = exp(-q1*q1) * (.55+.45*sin(a*19.+t*.5+sin(a*5.)*3.));
        c += vec3(.05,.42,.36)*band*(.5+k*.25);
        c += vec3(.38,.08,.42)*exp(-q2*q2)*(.5+.5*sin(a*11.-t*.35))*.5;
        c += vec3(.5,.35,.75)*pow(max(dot(d,normalize(vec3(.34,.42,-.84))),0.0001),22.)*.45;
        gl_FragColor = vec4(c,1.); }`,
      }),
    [],
  );
  const moonTex = useMemo(
    () =>
      canvasTex(512, 256, (g) => {
        g.fillStyle = '#fff1c9';
        g.fillRect(0, 0, 512, 256);
        const r = rng(7);
        for (let i = 0; i < 70; i++) {
          g.fillStyle = `rgba(190,160,130,${0.12 + r() * 0.22})`;
          g.beginPath();
          g.arc(r() * 512, r() * 256, 3 + r() * r() * 30, 0, 7);
          g.fill();
        }
      }),
    [],
  );
  const grp = useRef<THREE.Group>(null);
  useFrame(({ clock, camera }) => {
    m.uniforms.t.value = clock.elapsedTime;
    m.uniforms.k.value = festivalAudio.kick();
    if (grp.current) grp.current.position.copy(camera.position);
  });
  return (
    <group ref={grp}>
      <mesh material={m} renderOrder={-10}>
        <sphereGeometry args={[320, 48, 32]} />
      </mesh>
      <Stars radius={200} depth={60} count={2600} factor={6} fade speed={1.2} />
      <group position={[84, 104, -208]}>
        <mesh>
          <sphereGeometry args={[17, 40, 32]} />
          <meshBasicMaterial map={moonTex} fog={false} color="#ffffff" />
        </mesh>
        <Halo color="#c9a8ff" size={110} opacity={0.4} />
      </group>
    </group>
  );
}

export function Ground() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(300, 300, 150, 150);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const cols: number[] = [];
    const a = new THREE.Color('#1d1650');
    const b = new THREE.Color('#165058');
    const c = new THREE.Color('#47206b');
    const t = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const d = Math.hypot(x, z);
      const n = Math.sin(x * 0.11) * Math.cos(z * 0.13) * 0.5 + 0.5;
      const n2 = Math.sin(x * 0.047 + z * 0.061) * 0.5 + 0.5;
      const lift = THREE.MathUtils.smoothstep(d, 62, 105);
      p.setY(i, lift * (7 + Math.sin(x * 0.08) * 4 + Math.cos(z * 0.07) * 5) - 0.02);
      t.copy(a).lerp(b, n).lerp(c, n2 * 0.7);
      cols.push(t.r, t.g, t.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.92} />
    </mesh>
  );
}

export function Paths() {
  const r = useRef<THREE.InstancedMesh>(null);
  const stones = useMemo(() => {
    const out: { p: THREE.Vector3; d: number; c: THREE.Color; s: number }[] = [];
    const R = rng(11);
    Object.values(LAYOUT).forEach((a) => {
      const end = new THREE.Vector3(...a.pos);
      const L = end.length();
      const dir = end.clone().normalize();
      const side = new THREE.Vector3(-dir.z, 0, dir.x);
      for (let d = 5; d < L - a.r + 2; d += 1.15) {
        for (const off of [-0.75, 0.75]) {
          const p = dir.clone().multiplyScalar(d).addScaledVector(side, Math.sin((d / L) * Math.PI * 2) * 2.2 + off + (R() - 0.5) * 0.4);
          out.push({ p, d, c: new THREE.Color(a.color), s: 0.42 + R() * 0.2 });
        }
      }
    });
    return out;
  }, []);
  useLayoutEffect(() => {
    if (!r.current) return;
    const o = new THREE.Object3D();
    stones.forEach((s, i) => {
      o.position.set(s.p.x, 0.04, s.p.z);
      o.scale.set(s.s, 0.07, s.s);
      o.rotation.y = i;
      o.updateMatrix();
      r.current!.setMatrixAt(i, o.matrix);
    });
  }, [stones]);
  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    if (!r.current) return;
    const b = festivalAudio.beat();
    stones.forEach((s, i) => {
      const w = Math.pow(Math.max(0, Math.sin(s.d * 0.38 - (b * Math.PI) / 2)), 8);
      r.current!.setColorAt(i, tmp.copy(s.c).multiplyScalar(0.32 + w * 1.7));
    });
    if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={r} args={[undefined, undefined, stones.length]} frustumCulled={false}>
      <cylinderGeometry args={[1, 1.1, 1, 9]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

function glowMat(k: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.75 });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => 'glow' + k;
  return m;
}

interface InstanceItem { p: [number, number, number]; s: [number, number, number]; r?: [number, number, number]; c: string }

function Instances({ items, geometry, material }: { items: InstanceItem[]; geometry: THREE.BufferGeometry; material: THREE.Material }) {
  const r = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!r.current) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    items.forEach((it, i) => {
      o.position.set(...it.p);
      o.scale.set(...it.s);
      o.rotation.set(...(it.r ?? [0, 0, 0]));
      o.updateMatrix();
      r.current!.setMatrixAt(i, o.matrix);
      r.current!.setColorAt(i, c.set(it.c));
    });
    r.current.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={r} args={[geometry, material, items.length]} castShadow />;
}

export function Flora() {
  const d = useMemo(() => {
    const R = rng(23);
    const trunks: InstanceItem[] = [];
    const leaves: InstanceItem[] = [];
    const stems: InstanceItem[] = [];
    const caps: InstanceItem[] = [];
    const dots: InstanceItem[] = [];
    const leafCols = ['#ff5fa8', '#8f6bff', '#2fd9c3', '#ff9a3d', '#5aa8ff', '#c45cff'];
    let n = 0;
    while (n < 80) {
      const a = R() * 6.283;
      const rad = 16 + Math.sqrt(R()) * 74;
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      if (nearArea(x, z, 6) || ((Math.abs(x) < 26 && z < -34) || ((Math.abs(x) < 5 || Math.abs(z + 2) < 5) && rad < 40))) continue;
      n++;
      const y = THREE.MathUtils.smoothstep(rad, 62, 105) * 7;
      const s = 0.8 + R() * 1.1;
      const col = leafCols[Math.floor(R() * 6)];
      const lean = (R() - 0.5) * 0.3;
      trunks.push({ p: [x, y + 2 * s, z], s: [s, s, s], r: [0, R() * 6, lean], c: '#3a2257' });
      for (let k = 0; k < 6; k++) {
        const q = (k / 6) * 6.28;
        leaves.push({
          p: [x - lean * 3 * s + (k ? Math.cos(q) * 1.4 * s : 0), y + (4.4 + (k ? R() * 0.9 - 0.4 : 1)) * s, z + (k ? Math.sin(q) * 1.4 * s : 0)],
          s: [(k ? 1 + R() * 0.45 : 1.7) * s, (k ? 1 + R() * 0.45 : 1.7) * s, (k ? 1 + R() * 0.45 : 1.7) * s],
          r: [R() * 3, R() * 3, 0],
          c: col,
        });
      }
    }
    const capCols = ['#ff4f7e', '#52e0ff', '#ffb02e', '#b57bff', '#6dff9c'];
    let m = 0;
    while (m < 130) {
      const a = R() * 6.283;
      const rad = 9 + R() * 55;
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      if (nearArea(x, z, 0.5) || ((Math.abs(x) < 3.5 || Math.abs(z + 2) < 3.5) && rad < 36)) continue;
      m++;
      const s = 0.25 + R() * R() * 0.9;
      const c = capCols[Math.floor(R() * 5)];
      stems.push({ p: [x, s * 0.6, z], s: [s * 0.32, s * 1.2, s * 0.32], c: '#f4e6ff' });
      caps.push({ p: [x, s * 1.15, z], s: [s, s * 0.75, s], c });
      for (let k = 0; k < 3; k++) {
        const q = k * 2.1 + R();
        dots.push({ p: [x + Math.cos(q) * s * 0.55, s * 1.74, z + Math.sin(q) * s * 0.55], s: [s * 0.13, s * 0.13, s * 0.13], c: '#ffffff' });
      }
    }
    return { trunks, leaves, stems, caps, dots };
  }, []);
  const g = useMemo(
    () => ({
      trunk: new THREE.CylinderGeometry(0.22, 0.52, 4.4, 9),
      leaf: new THREE.IcosahedronGeometry(1, 2),
      stem: new THREE.CylinderGeometry(0.7, 1, 1, 9),
      cap: new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      dot: new THREE.SphereGeometry(1, 8, 6),
      wood: glowMat(0.12),
      foliage: glowMat(0.36),
      lit: glowMat(0.75),
      white: glowMat(1.2),
    }),
    [],
  );
  useFrame(() => {
    const k = festivalAudio.kick();
    g.lit.emissiveIntensity = 1;
    g.lit.color.setScalar(0.85 + k * 0.45);
    g.foliage.color.setScalar(0.92 + k * 0.14 * motionScale());
  });
  return (
    <>
      <Instances items={d.trunks} geometry={g.trunk} material={g.wood} />
      <Instances items={d.leaves} geometry={g.leaf} material={g.foliage} />
      <Instances items={d.stems} geometry={g.stem} material={g.wood} />
      <Instances items={d.caps} geometry={g.cap} material={g.lit} />
      <Instances items={d.dots} geometry={g.dot} material={g.white} />
    </>
  );
}

function Tower({ position, r, h, roof, win = '#ffd267' }: { position: [number, number, number]; r: number; h: number; roof?: boolean; win?: string }) {
  return (
    <group position={position}>
      <mesh material={festivalMat('#4b2a86', 0.2)} position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[r * 0.85, r, h, 18]} />
      </mesh>
      <mesh material={festivalMat('#ff7a1f', 0.32)} position={[0, h + r * 1.3, 0]}>
        <coneGeometry args={[r * 1.35, r * 2.8, 18]} />
      </mesh>
      <mesh material={festivalMat('#ffcf4a', 0.8)} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r * 1.05, 0.22, 8, 28]} />
      </mesh>
      <mesh material={festivalMat('#ffe27a', 2)} position={[0, h + r * 2.85, 0]}>
        <sphereGeometry args={[0.35, 12, 8]} />
      </mesh>
      {[0.42, 0.74].map((f) => (
        <group key={f} position={[0, h * f, r * 0.93]}>
          <mesh>
            <planeGeometry args={[r * 0.45, r * 0.65]} />
            <meshBasicMaterial color={win} toneMapped={false} />
          </mesh>
          <mesh position={[0, r * 0.32, 0]}>
            <circleGeometry args={[r * 0.225, 16, 0, Math.PI]} />
            <meshBasicMaterial color={win} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {roof && <JackPumpkin position={[0, h + r * 4, 0]} size={r * 0.5} float={0.3} halo={false} />}
    </group>
  );
}

export function Castle() {
  const mats = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f26d14', emissive: '#c2410c', emissiveIntensity: 0.45, roughness: 0.55 }), []);
  const door = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffd45e', toneMapped: false }), []);
  useFrame(() => {
    const k = festivalAudio.kick();
    mats.emissiveIntensity = 0.36 + k * 0.22;
    door.color.set('#ffd45e').multiplyScalar(1 + k * 0.5);
  });
  const arch = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-2.6, 0);
    s.lineTo(-2.6, 3.2);
    s.absarc(0, 3.2, 2.6, Math.PI, 0, true);
    s.lineTo(2.6, 0);
    return s;
  }, []);
  const eye = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 2, 0, Math.PI, false);
    s.quadraticCurveTo(0, 0.9, 2, 0);
    return s;
  }, []);
  // lanternGeo doubles as the castle's main-keep silhouette, exactly as the source reuses it
  return (
    <group position={[0, 0, -66]}>
      <mesh geometry={lanternGeo} material={mats} position={[0, 12, 0]} scale={[17, 14, 13]} />
      {([[-4.8, 17], [4.8, 17]] as const).map(([x, y]) => (
        <mesh key={x} position={[x, y, 12.6]} material={door}>
          <shapeGeometry args={[eye]} />
        </mesh>
      ))}
      <mesh position={[0, 3.6, 13.4]} material={door}>
        <shapeGeometry args={[arch]} />
      </mesh>
      {[-8.5, 8.5].map((x) => (
        <mesh key={x} position={[x, 10, 11.3]} rotation={[0, x * 0.065, 0]} material={door}>
          <circleGeometry args={[1.1, 20]} />
        </mesh>
      ))}
      <mesh material={festivalMat('#4f8f45', 0.25)} position={[1, 28, 0]} rotation={[0, 0, -0.28]}>
        <cylinderGeometry args={[1, 2.2, 6, 10]} />
      </mesh>
      <Tower position={[-18, 0, 1]} r={4} h={23} roof />
      <Tower position={[18, 0, 1]} r={4} h={23} roof />
      <Tower position={[-27, 0, 8]} r={2.8} h={14} />
      <Tower position={[27, 0, 8]} r={2.8} h={14} />
      <Tower position={[-9, 18, -3]} r={2.3} h={13} />
      <Tower position={[9, 18, -3]} r={2.3} h={13} />
      <Tower position={[0, 24, -4]} r={2.7} h={12} roof />
      <Bulbs
        points={[
          ...catenary([-18, 23, 4], [0, 31, 5], 18, 3),
          ...catenary([0, 31, 5], [18, 23, 4], 18, 3),
          ...catenary([-27, 14, 10], [-18, 20, 6], 9, 1.5),
          ...catenary([18, 20, 6], [27, 14, 10], 9, 1.5),
        ]}
      />
      <Halo color="#ff7a1f" position={[0, 14, -8]} size={90} opacity={0.35} beat={0.08} />
    </group>
  );
}

export function Lanterns({ count = 90 }: { count?: number }) {
  const r = useRef<THREE.InstancedMesh>(null);
  const d = useMemo(() => {
    const R = rng(41);
    const cols = ['#ffb13d', '#ff6f9f', '#ffd76a', '#8ee7ff'];
    return Array.from({ length: count }, () => ({ x: (R() - 0.5) * 120, z: (R() - 0.5) * 120, y: R() * 30, v: 0.3 + R() * 0.7, ph: R() * 6, c: cols[Math.floor(R() * 4)], s: 0.25 + R() * 0.25 }));
  }, [count]);
  useLayoutEffect(() => {
    if (!r.current) return;
    const c = new THREE.Color();
    d.forEach((l, i) => r.current!.setColorAt(i, c.set(l.c).multiplyScalar(1.5)));
  }, [d]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (!r.current) return;
    const t = clock.elapsedTime;
    const k = festivalAudio.kick();
    d.forEach((l, i) => {
      o.position.set(l.x + Math.sin(t * 0.3 + l.ph) * 2, 13 + (l.y + t * l.v) % 30, l.z + Math.cos(t * 0.24 + l.ph) * 2);
      o.scale.set(l.s, l.s * 1.35, l.s).multiplyScalar(1 + k * 0.12);
      o.updateMatrix();
      r.current!.setMatrixAt(i, o.matrix);
    });
    r.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={r} args={[undefined, undefined, count]} frustumCulled={false}>
      <capsuleGeometry args={[0.55, 0.35, 5, 12]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

export function Flyers() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    refs.current.forEach((g, i) => {
      if (!g) return;
      const t = clock.elapsedTime * (0.12 + i * 0.012) + i * 1.3;
      const R = 17 + i * 4;
      g.position.set(Math.cos(t) * R, 10 + i * 1.5 + Math.sin(t * 4) * 1.2, Math.sin(t) * R - 8);
      g.rotation.y = -t;
    });
  });
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }}>
          <FestivalCreature type={i % 2 ? 'ghost' : 'bat'} color={([undefined, '#d8fff0', '#ff7ac0', '#ffe9fb', '#4fc8ff'] as const)[i]} scale={0.8} seed={i} shadow={false} />
        </group>
      ))}
    </>
  );
}

export interface FestivalWorldProps {
  /** Device-tiered: lower lantern/sparkle counts on weaker devices (PF1/PF4). */
  low?: boolean;
}

/** Everything in section 9's budget table outside the active area: sky, ground, paths, flora, castle, lanterns, flyers. */
export function FestivalWorld({ low = false }: FestivalWorldProps) {
  return (
    <>
      <Sky />
      <Ground />
      <Paths />
      <Flora />
      <Castle />
      <Lanterns count={low ? 50 : 100} />
      <Flyers />
      <Sparkles count={low ? 180 : 420} scale={[100, 9, 100]} position={[0, 4.5, 0]} size={7} speed={0.5} color="#d8ff7a" />
      <Sparkles count={low ? 80 : 200} scale={[90, 28, 90]} position={[0, 16, -10]} size={5} speed={0.25} color="#ffb6f0" />
      {([[-12, 6, -8], [13, 7, -6], [-14, 8, 14], [14, 5.5, 13], [-7, 11, -36], [8, 12, 20]] as const).map((p, i) => (
        <JackPumpkin key={i} position={[p[0], p[1], p[2]]} size={0.9 + (i % 3) * 0.25} face={i} phase={i} rotation={Math.atan2(-p[0], -p[2])} />
      ))}
    </>
  );
}
