import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PORTAL, pathX, terrainHeight } from '@/lib/terrain';
import { homeMotion } from './motion';

/* ------------------------------------------------------------------ */
/* Glowing ground mist: big drifting noise layers (cheap fragment shader) */
/* ------------------------------------------------------------------ */
const MIST_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const MIST_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform float uOpacity;
uniform float uScale;
uniform float uSpeed;
varying vec2 vUv;
varying vec3 vWorld;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
void main() {
  vec2 p = vWorld.xz * uScale + vec2(uTime * uSpeed, uTime * uSpeed * 0.45);
  float n = fbm(p + fbm(p * 0.7 + uTime * uSpeed * 0.3) * 1.4);
  float a = smoothstep(0.38, 0.88, n);
  float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x) * smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
  float d = distance(cameraPosition, vWorld);
  a *= smoothstep(5.0, 20.0, d) * (1.0 - smoothstep(70.0, 105.0, d));
  gl_FragColor = vec4(uColor, a * uOpacity * edge);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function MistLayer({ y, color, opacity, scale = 0.07, speed = 0.05, size = [110, 90], center = [0, -22] }: { y: number; color: string; opacity: number; scale?: number; speed?: number; size?: [number, number]; center?: [number, number] }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uScale: { value: scale }, uSpeed: { value: speed } }), [color, opacity, scale, speed]);
  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime * (0.35 + 0.65 * homeMotion());
  });
  return (
    <mesh position={[center[0], y, center[1]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
      <planeGeometry args={size} />
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={MIST_VERT} fragmentShader={MIST_FRAG} transparent depthWrite={false} fog={false} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Moon (fog-free so it stays bright and crisp at any distance)         */
/* ------------------------------------------------------------------ */
export function NightMoon({ position = [17, 19, -66] as [number, number, number], scale = 5.2 }: { position?: [number, number, number]; scale?: number }) {
  const mats = useMemo(() => {
    const core = new THREE.MeshBasicMaterial({ color: '#fff1c7', fog: false, toneMapped: false });
    core.color.multiplyScalar(1.5);
    const halo1 = new THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: 0.16, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const halo2 = new THREE.MeshBasicMaterial({ color: '#b9a4ff', transparent: true, opacity: 0.1, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const spot = new THREE.MeshBasicMaterial({ color: '#e9d8a4', transparent: true, opacity: 0.55, fog: false, toneMapped: false });
    return { core, halo1, halo2, spot };
  }, []);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return (
    <group position={position} scale={scale}>
      <mesh material={mats.core}><sphereGeometry args={[1, 32, 24]} /></mesh>
      {[[-0.32, 0.22, 0.2], [0.3, -0.18, 0.14], [0.05, 0.42, 0.1]].map(([x, yy, r], i) => (
        <mesh key={i} position={[x, yy, 0.93]} material={mats.spot}><circleGeometry args={[r, 18]} /></mesh>
      ))}
      <mesh scale={1.45} material={mats.halo1}><sphereGeometry args={[1, 24, 18]} /></mesh>
      <mesh scale={2.3} material={mats.halo2}><sphereGeometry args={[1, 24, 18]} /></mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Soft light beam rising from the portal                               */
/* ------------------------------------------------------------------ */
const BEAM_VERT = /* glsl */ `
varying float vH;
void main() { vH = clamp((position.y + 15.0) / 30.0, 0.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BEAM_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uTime;
varying float vH;
void main() {
  float a = pow(1.0 - vH, 1.7) * (0.2 + 0.05 * sin(uTime * 0.9));
  gl_FragColor = vec4(uColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function PortalBeam() {
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color('#b9a4ff') }, uTime: { value: 0 } }), []);
  useFrame(({ clock }) => { uniforms.uTime.value = clock.elapsedTime; });
  return (
    <mesh position={[PORTAL.x, PORTAL.y + 10, PORTAL.z]} renderOrder={4}>
      <cylinderGeometry args={[1.6, 3.4, 30, 32, 1, true]} />
      <shaderMaterial uniforms={uniforms} vertexShader={BEAM_VERT} fragmentShader={BEAM_FRAG} transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} fog={false} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Standing stones with softly glowing runes around the portal mound     */
/* ------------------------------------------------------------------ */
export function StandingStones() {
  const stones = useMemo(() => {
    const out: { x: number; z: number; h: number; ry: number }[] = [];
    const cx = PORTAL.x;
    const cz = PORTAL.z;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.12 + (i / 6) * 0.76); // a half-ring in front of the portal
      const rx = 5.4;
      const rz = 3.4;
      const x = cx + Math.cos(a) * rx * (i % 2 ? 1.06 : 1) * (Math.cos(a) > 0 ? 1 : 1);
      const z = cz + 2.5 + Math.sin(a) * rz;
      out.push({ x, z, h: 1.5 + ((i * 7) % 5) * 0.28, ry: -a + Math.PI / 2 });
    }
    return out;
  }, []);
  const runeMat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: '#c9b8ff', toneMapped: false });
    m.color.multiplyScalar(2.4);
    return m;
  }, []);
  useEffect(() => () => runeMat.dispose(), [runeMat]);
  return (
    <group>
      {stones.map((s, i) => {
        const y = terrainHeight(s.x, s.z);
        return (
          <group key={i} position={[s.x, y, s.z]} rotation={[0, s.ry, 0]}>
            <mesh position={[0, s.h / 2 - 0.1, 0]}>
              <boxGeometry args={[0.7, s.h, 0.5]} />
              <meshStandardMaterial color="#5d5496" roughness={0.95} />
            </mesh>
            <mesh position={[0, s.h * 0.55, 0.26]} material={runeMat}>
              <boxGeometry args={[0.16, 0.5, 0.02]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/** Warm lantern light with a gentle, slow flicker (never faster than ~1 Hz). */
export function FlickerLight({ position, color = '#ffb45c', intensity = 14, distance = 15, phase = 0 }: { position: [number, number, number]; color?: string; intensity?: number; distance?: number; phase?: number }) {
  const ref = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.intensity = intensity * (1 + (Math.sin(t * 5.5 + phase) * 0.05 + Math.sin(t * 2.3 + phase * 2) * 0.08) * homeMotion());
  });
  return <pointLight ref={ref} position={position} color={color} intensity={intensity} distance={distance} decay={2} />;
}

export function pathLightPositions(): [number, number, number][] {
  return [9, 1, -7, -14].map((z) => [pathX(z), terrainHeight(pathX(z), z) + 2.6, z]);
}
