import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { locate } from './chapters';
import { seeded } from '@/lib/id';
import type { V3 } from './rail';

/** One moment of the sky, light and fog. Keys are blended by scroll progress. */
export interface AtmoKey {
  at: number;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiI: number;
  key: string;
  keyI: number;
  /** Direction the key light comes from (it always points at the world origin). */
  keyPos: V3;
  /** 0..1 star brightness. */
  stars: number;
  /** The sun or the moon: a soft glowing disc placed relative to the camera. */
  sun: { pos: V3; color: string; scale: number; opacity: number };
}

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FRAG = /* glsl */ `
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBottom;
varying vec3 vDir;
void main() {
  float h = vDir.y;
  vec3 c = h > 0.2 ? mix(uMid, uTop, smoothstep(0.2, 0.9, h)) : mix(uBottom, uMid, smoothstep(-0.12, 0.2, h));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const lerp = THREE.MathUtils.lerp;
const mix = (out: THREE.Color, a: THREE.Color[], i: number, t: number) => out.copy(a[i]).lerp(a[i + 1], t);

function compile(keys: AtmoKey[]) {
  const ks = keys.length >= 2 ? keys : [keys[0], { ...keys[0], at: 1 }];
  const col = (f: (k: AtmoKey) => string) => ks.map((k) => new THREE.Color(f(k)));
  return {
    ks,
    at: ks.map((k) => k.at),
    skyTop: col((k) => k.skyTop),
    skyMid: col((k) => k.skyMid),
    skyBottom: col((k) => k.skyBottom),
    fog: col((k) => k.fog),
    hemiSky: col((k) => k.hemiSky),
    hemiGround: col((k) => k.hemiGround),
    key: col((k) => k.key),
    sun: col((k) => k.sun.color),
  };
}

function StarPoints({ count, opacityRef }: { count: number; opacityRef: MutableRefObject<THREE.PointsMaterial | null> }) {
  const geo = useMemo(() => {
    const r = seeded(11);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    const tints = ['#ffffff', '#ffe9b8', '#d9ccff', '#ffd1e6'];
    for (let i = 0; i < count; i++) {
      const u = r() * Math.PI * 2;
      const y = 0.04 + r() * 0.96; // upper hemisphere only
      const rad = Math.sqrt(1 - y * y);
      pos.set([Math.cos(u) * rad * 94, y * 94, Math.sin(u) * rad * 94], i * 3);
      c.set(tints[i % tints.length]).multiplyScalar(0.6 + r() * 0.4);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [count]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <points geometry={geo} renderOrder={-9} frustumCulled={false}>
      <pointsMaterial ref={opacityRef} size={2.4} sizeAttenuation={false} vertexColors transparent opacity={0} depthWrite={false} fog={false} />
    </points>
  );
}

interface Props {
  keys: AtmoKey[];
  /** Smoothed scroll progress (same value the camera uses). */
  smooth: MutableRefObject<number>;
  starCount?: number;
}

/**
 * Sky dome, stars, sun or moon, fog and the three scene lights, all blended from AtmoKeys by scroll progress.
 * The dome follows the camera, so it never gets closer however far the camera travels.
 */
export function AtmosphereRig({ keys, smooth, starCount = 900 }: Props) {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const C = useMemo(() => compile(keys), [keys]);
  const first = C.ks[0];
  const group = useRef<THREE.Group>(null);
  const sunGroup = useRef<THREE.Group>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const dir = useRef<THREE.DirectionalLight>(null);
  const starMat = useRef<THREE.PointsMaterial | null>(null);
  const core = useRef<THREE.MeshBasicMaterial>(null);
  const halo1 = useRef<THREE.MeshBasicMaterial>(null);
  const halo2 = useRef<THREE.MeshBasicMaterial>(null);
  const uniforms = useMemo(() => ({ uTop: { value: new THREE.Color(first.skyTop) }, uMid: { value: new THREE.Color(first.skyMid) }, uBottom: { value: new THREE.Color(first.skyBottom) } }), [first]);
  const tmp = useMemo(() => ({ c: new THREE.Color(), p: new THREE.Vector3() }), []);

  useEffect(() => {
    if (!scene.fog) scene.fog = new THREE.Fog(first.fog, first.fogNear, first.fogFar);
    return () => {
      scene.fog = null;
    };
  }, [scene, first]);

  useFrame(() => {
    const { i, t: lt } = locate(smooth.current, C.at);
    const t = lt * lt * (3 - 2 * lt);
    const a = C.ks[i];
    const b = C.ks[i + 1];
    mix(uniforms.uTop.value, C.skyTop, i, t);
    mix(uniforms.uMid.value, C.skyMid, i, t);
    mix(uniforms.uBottom.value, C.skyBottom, i, t);
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      mix(fog.color, C.fog, i, t);
      fog.near = lerp(a.fogNear, b.fogNear, t);
      fog.far = lerp(a.fogFar, b.fogFar, t);
    }
    if (hemi.current) {
      mix(hemi.current.color, C.hemiSky, i, t);
      mix(hemi.current.groundColor, C.hemiGround, i, t);
      hemi.current.intensity = lerp(a.hemiI, b.hemiI, t);
    }
    if (dir.current) {
      mix(dir.current.color, C.key, i, t);
      dir.current.intensity = lerp(a.keyI, b.keyI, t);
      dir.current.position.set(lerp(a.keyPos[0], b.keyPos[0], t), lerp(a.keyPos[1], b.keyPos[1], t), lerp(a.keyPos[2], b.keyPos[2], t));
    }
    if (starMat.current) starMat.current.opacity = lerp(a.stars, b.stars, t);
    if (group.current) group.current.position.copy(camera.position);
    if (sunGroup.current) {
      sunGroup.current.position.set(lerp(a.sun.pos[0], b.sun.pos[0], t), lerp(a.sun.pos[1], b.sun.pos[1], t), lerp(a.sun.pos[2], b.sun.pos[2], t));
      sunGroup.current.scale.setScalar(lerp(a.sun.scale, b.sun.scale, t));
      const o = lerp(a.sun.opacity, b.sun.opacity, t);
      sunGroup.current.visible = o > 0.01;
      mix(tmp.c, C.sun, i, t);
      if (core.current) core.current.color.copy(tmp.c).multiplyScalar(1.5);
      if (halo1.current) {
        halo1.current.color.copy(tmp.c);
        halo1.current.opacity = 0.2 * o;
      }
      if (halo2.current) {
        halo2.current.color.copy(tmp.c);
        halo2.current.opacity = 0.09 * o;
      }
    }
  });

  return (
    <>
      <fog attach="fog" args={[first.fog, first.fogNear, first.fogFar]} />
      <group ref={group}>
        <mesh renderOrder={-10} frustumCulled={false}>
          <sphereGeometry args={[100, 32, 20]} />
          <shaderMaterial uniforms={uniforms} vertexShader={SKY_VERT} fragmentShader={SKY_FRAG} side={THREE.BackSide} depthWrite={false} fog={false} />
        </mesh>
        <StarPoints count={starCount} opacityRef={starMat} />
        <group ref={sunGroup}>
          <mesh renderOrder={-8}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshBasicMaterial ref={core} toneMapped={false} fog={false} depthWrite={false} />
          </mesh>
          <mesh scale={1.5} renderOrder={-8}>
            <sphereGeometry args={[1, 18, 12]} />
            <meshBasicMaterial ref={halo1} transparent depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <mesh scale={2.6} renderOrder={-8}>
            <sphereGeometry args={[1, 18, 12]} />
            <meshBasicMaterial ref={halo2} transparent depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      </group>
      <hemisphereLight ref={hemi} args={[first.hemiSky, first.hemiGround, first.hemiI]} />
      <directionalLight ref={dir} position={first.keyPos} intensity={first.keyI} color={first.key} />
    </>
  );
}
