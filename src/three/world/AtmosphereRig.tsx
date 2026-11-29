import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { seeded } from '@/lib/id';
import { blendAtmo, compileAtmo, makeAtmoState, type AtmoKey } from './atmosphere';

export type { AtmoKey } from './atmosphere';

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

const SRGB = THREE.SRGBColorSpace;

/** A white radial gradient that fades smoothly to nothing. Tinted per frame through the sprite colour. Made once. */
function makeGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.15, 'rgba(255,255,255,0.6)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.18)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.04)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = SRGB;
  return tex;
}
const setRgb = (c: THREE.Color, v: readonly [number, number, number]) => c.setRGB(v[0], v[1], v[2], SRGB);

function StarPoints({ count, materialRef }: { count: number; materialRef: MutableRefObject<THREE.PointsMaterial | null> }) {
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
      <pointsMaterial ref={materialRef} size={2.4} sizeAttenuation={false} vertexColors transparent opacity={0} depthWrite={false} fog={false} />
    </points>
  );
}

interface Props {
  keys: AtmoKey[];
  /** Smoothed scroll progress: the same value the camera uses, so sky and camera move together. */
  smooth: MutableRefObject<number>;
  starCount?: number;
  /** The key light casts shadows (the stage must also ask for them). Off by default. */
  shadows?: boolean;
}

/**
 * Sky dome, stars, sun or moon, fog and the two scene lights, all blended from atmosphere keys by scroll progress.
 * The dome follows the camera, so it never gets closer however far the camera travels. Allocates nothing per frame.
 */
export function AtmosphereRig({ keys, smooth, starCount = 900, shadows = false }: Props) {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const compiled = useMemo(() => compileAtmo(keys), [keys]);
  const state = useMemo(() => makeAtmoState(), []);
  const first = compiled.keys[0];
  const rgb0 = compiled.rgb;
  const group = useRef<THREE.Group>(null);
  const sunGroup = useRef<THREE.Group>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const dir = useRef<THREE.DirectionalLight>(null);
  const starMat = useRef<THREE.PointsMaterial | null>(null);
  const core = useRef<THREE.MeshBasicMaterial>(null);
  const halo1 = useRef<THREE.SpriteMaterial>(null);
  const halo2 = useRef<THREE.SpriteMaterial>(null);
  const glow = useMemo(() => makeGlowTexture(), []);
  useEffect(() => () => glow.dispose(), [glow]);
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color().setRGB(rgb0.skyTop[0][0], rgb0.skyTop[0][1], rgb0.skyTop[0][2], SRGB) },
      uMid: { value: new THREE.Color().setRGB(rgb0.skyMid[0][0], rgb0.skyMid[0][1], rgb0.skyMid[0][2], SRGB) },
      uBottom: { value: new THREE.Color().setRGB(rgb0.skyBottom[0][0], rgb0.skyBottom[0][1], rgb0.skyBottom[0][2], SRGB) },
    }),
    [rgb0],
  );

  useFrame(() => {
    const s = blendAtmo(compiled, smooth.current, state);
    setRgb(uniforms.uTop.value, s.skyTop);
    setRgb(uniforms.uMid.value, s.skyMid);
    setRgb(uniforms.uBottom.value, s.skyBottom);
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      setRgb(fog.color, s.fog);
      fog.near = s.fogNear;
      fog.far = s.fogFar;
    }
    const h = hemi.current;
    if (h) {
      setRgb(h.color, s.hemiSky);
      setRgb(h.groundColor, s.hemiGround);
      h.intensity = s.hemiI;
    }
    const d = dir.current;
    if (d) {
      setRgb(d.color, s.key);
      d.intensity = s.keyI;
      d.position.set(s.keyPos[0], s.keyPos[1], s.keyPos[2]);
    }
    if (starMat.current) starMat.current.opacity = s.stars;
    if (group.current) group.current.position.copy(camera.position);
    const sg = sunGroup.current;
    if (sg) {
      sg.position.set(s.sunPos[0], s.sunPos[1], s.sunPos[2]);
      sg.scale.setScalar(s.sunScale);
      sg.visible = s.sunOpacity > 0.01;
      if (core.current) setRgb(core.current.color, s.sunColor).multiplyScalar(1.5);
      if (halo1.current) {
        setRgb(halo1.current.color, s.sunColor);
        halo1.current.opacity = 0.7 * s.sunOpacity;
      }
      if (halo2.current) {
        setRgb(halo2.current.color, s.sunColor);
        halo2.current.opacity = 0.32 * s.sunOpacity;
      }
    }
  });

  return (
    <>
      <fog attach="fog" args={[0, first.fogNear, first.fogFar]} />
      <group ref={group}>
        <mesh renderOrder={-10} frustumCulled={false}>
          <sphereGeometry args={[100, 32, 20]} />
          <shaderMaterial uniforms={uniforms} vertexShader={SKY_VERT} fragmentShader={SKY_FRAG} side={THREE.BackSide} depthWrite={false} fog={false} />
        </mesh>
        <StarPoints count={starCount} materialRef={starMat} />
        <group ref={sunGroup}>
          <mesh renderOrder={-8}>
            <sphereGeometry args={[1, 32, 20]} />
            <meshBasicMaterial ref={core} toneMapped={false} fog={false} depthWrite={false} />
          </mesh>
          {/* soft halos: camera-facing sprites with a smooth radial falloff (flat spheres would show hard rings) */}
          <sprite scale={[4.2, 4.2, 1]} renderOrder={-8}>
            <spriteMaterial ref={halo1} map={glow} transparent depthWrite={false} fog={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
          <sprite scale={[9, 9, 1]} renderOrder={-8}>
            <spriteMaterial ref={halo2} map={glow} transparent depthWrite={false} fog={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        </group>
      </group>
      <hemisphereLight ref={hemi} args={[0xffffff, 0x000000, first.hemiI]} />
      <directionalLight
        ref={dir}
        position={first.keyPos}
        intensity={first.keyI}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
    </>
  );
}
