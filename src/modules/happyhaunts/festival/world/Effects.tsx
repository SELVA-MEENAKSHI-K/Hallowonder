import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { festivalAudio, drainNoteQueue } from '@/services/audio/festivalEngine';
import { motionScale } from '@/three/common';

/**
 * Shared visual-effect primitives for the festival: glow halos, GPU fireworks, floating musical notes,
 * and spotlight beams. Ported from `happyhaunts-source/src/world/Effects.jsx`. Used by every area.
 */

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const glowTex = canvasTex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});

export function Halo({ color, size = 4, opacity = 0.6, position, beat = 0 }: { color: string; size?: number; opacity?: number; position?: [number, number, number]; beat?: number }) {
  const r = useRef<THREE.Sprite>(null);
  useFrame(() => {
    if (beat && r.current) r.current.scale.setScalar(size * (1 + festivalAudio.kick() * beat * motionScale()));
  });
  return (
    <sprite ref={r} position={position} scale={size}>
      <spriteMaterial map={glowTex} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
}

/* ---------- fireworks: GPU particles in a ring buffer ---------- */
const MAX = 6000;
type FireworkShape = 'sphere' | 'ring' | 'heart';
interface FireworkBurst { pos: [number, number, number]; color: string; shape: FireworkShape; loud: boolean }
const fireworksQueue: FireworkBurst[] = [];
/** Queues a firework burst. Call from any area's choreography logic. */
export function burstFirework(pos: [number, number, number], color: string, shape: FireworkShape = 'sphere', loud = true): void {
  if (fireworksQueue.length < 30) fireworksQueue.push({ pos, color, shape, loud });
}
const PALETTE = ['#ff8a2a', '#ff4fa8', '#7dffb0', '#58d6ff', '#ffe45c', '#b57bff'];
export const randFireworkColor = (): string => PALETTE[Math.floor(Math.random() * PALETTE.length)];

export function Fireworks() {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const add = (n: string, s: number) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(MAX * s), s).setUsage(THREE.DynamicDrawUsage));
    add('position', 3);
    add('vel', 3);
    add('col', 3);
    add('birth', 1);
    add('life', 1);
    (g.attributes.birth.array as Float32Array).fill(-100);
    return g;
  }, []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { time: { value: 0 }, px: { value: 1 } },
        vertexShader: `attribute vec3 vel; attribute vec3 col; attribute float birth; attribute float life; uniform float time; uniform float px; varying vec3 vC; varying float vA;
      void main(){ float a = time - birth; float k = a / life; if(a < 0. || k > 1.){ gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; return; }
      vec3 p = position + vel * (1. - exp(-a*1.8))/1.8 + vec3(0.,-1.6*a*a,0.);
      vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv; gl_PointSize = px * (720. / -mv.z) * (1.-k*.6);
      vA = (1.-k*k) * (k > .6 ? .6 + .4*sin(time*40. + birth*900. + vel.x*7.) : 1.); vC = col; }`,
        fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord-.5)*2.; if(d>1.) discard; float g = pow(max(1.-d,0.0001),1.7); gl_FragColor = vec4(vC*2.8 + g*.6, min(1., g*1.5)*vA); }`,
      }),
    [],
  );
  const cur = useRef(0);
  useFrame(({ clock, gl }) => {
    const t = clock.elapsedTime;
    material.uniforms.time.value = t;
    material.uniforms.px.value = gl.getPixelRatio();
    if (!fireworksQueue.length) return;
    const A = geo.attributes;
    const c = new THREE.Color();
    for (const f of fireworksQueue.splice(0)) {
      const heart = f.shape === 'heart';
      const n = heart ? 260 : 170;
      for (let i = 0; i < n; i++) {
        const j = (cur.current = (cur.current + 1) % MAX);
        let vx: number, vy: number, vz: number;
        if (heart) {
          const a = (i / n) * Math.PI * 2;
          const s = 1.05 * (i % 3 === 0 ? 0.82 : 1);
          vx = 16 * Math.sin(a) ** 3 * s;
          vy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s + 6;
          vz = Math.random() - 0.5;
        } else {
          const u = Math.random() * 2 - 1;
          const a = Math.random() * 6.283;
          const r = Math.sqrt(1 - u * u);
          const s = f.shape === 'ring' ? 15 : 8 + Math.random() * 7;
          vx = r * Math.cos(a) * s;
          vy = u * s * (f.shape === 'ring' ? 0.08 : 1);
          vz = r * Math.sin(a) * s;
        }
        (A.position as THREE.BufferAttribute).setXYZ(j, ...f.pos);
        (A.vel as THREE.BufferAttribute).setXYZ(j, vx, vy, vz);
        c.set(i % 5 === 0 && !heart ? '#fff3c4' : f.color);
        (A.col as THREE.BufferAttribute).setXYZ(j, c.r, c.g, c.b);
        (A.birth as THREE.BufferAttribute).setX(j, t + Math.random() * 0.05);
        (A.life as THREE.BufferAttribute).setX(j, heart ? 3.4 : 1.4 + Math.random());
      }
      if (f.loud) festivalAudio.boom();
    }
    for (const key of Object.keys(A)) (A[key] as THREE.BufferAttribute).needsUpdate = true;
  });
  return <points geometry={geo} material={material} frustumCulled={false} />;
}

/* ---------- floating musical notes (drains the audio engine's note queue) ---------- */
const noteTex = ['♪', '♫', '♬', '♩'].map((ch) =>
  canvasTex(96, 96, (g) => {
    g.font = 'bold 72px serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = '#fff';
    g.shadowBlur = 14;
    g.fillStyle = '#fff';
    g.fillText(ch, 48, 52);
  }),
);

interface NoteSlot { age: number; x: number; y: number; z: number; ph: number }

export function Notes() {
  const refs = useRef<(THREE.Sprite | null)[]>([]);
  const data = useRef<NoteSlot[]>(Array.from({ length: 90 }, () => ({ age: 9, x: 0, y: 0, z: 0, ph: 0 })));
  const cur = useRef(0);
  useFrame((_, dt) => {
    for (const q of drainNoteQueue()) {
      const i = (cur.current = (cur.current + 1) % 90);
      const s = refs.current[i];
      data.current[i] = { age: 0, x: q.x + (Math.random() - 0.5) * 0.8, y: q.y, z: q.z + (Math.random() - 0.5) * 0.8, ph: Math.random() * 6 };
      (s?.material as THREE.SpriteMaterial | undefined)?.color.set(q.color || randFireworkColor()).multiplyScalar(1.6);
    }
    data.current.forEach((d, i) => {
      const s = refs.current[i];
      if (!s) return;
      d.age += dt * motionScale();
      s.visible = d.age < 2.6;
      if (!s.visible) return;
      s.position.set(d.x + Math.sin(d.age * 3 + d.ph) * 0.45, d.y + d.age * 1.5, d.z);
      s.scale.setScalar(Math.min(1, d.age * 6) * 0.85);
      const mat = s.material as THREE.SpriteMaterial;
      mat.opacity = Math.min(1, (2.6 - d.age) * 1.4);
      mat.rotation = Math.sin(d.age * 4 + d.ph) * 0.3;
    });
  });
  return (
    <group>
      {data.current.map((_, i) => (
        <sprite key={i} ref={(el) => { refs.current[i] = el; }} visible={false}>
          <spriteMaterial map={noteTex[i % 4]} transparent depthWrite={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}

/* ---------- stage spotlight beams ---------- */
const beamGeo = new THREE.ConeGeometry(1, 1, 32, 1, true).translate(0, -0.5, 0);
export function Beam({ position, color, length = 16, width = 2.4, phase = 0, swing = 0.5, base = [0, 0] }: {
  position: [number, number, number];
  color: string;
  length?: number;
  width?: number;
  phase?: number;
  swing?: number;
  base?: [number, number];
}) {
  const r = useRef<THREE.Mesh>(null);
  const m = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { c: { value: new THREE.Color(color) }, k: { value: 1 } },
        vertexShader:
          'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = -position.y; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }',
        fragmentShader:
          'uniform vec3 c; uniform float k; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(clamp(abs(dot(normalize(vN),normalize(vV))),0.0001,1.),1.8); gl_FragColor = vec4(c, f*pow(clamp(1.-vY,0.,1.),1.3)*.42*k); }',
      }),
    [color],
  );
  useFrame(() => {
    if (!r.current) return;
    const b = festivalAudio.beat();
    const sw = swing * motionScale();
    r.current.rotation.set(base[0] + Math.cos((b * Math.PI) / 4 + phase) * sw * 0.5, 0, base[1] + Math.sin((b * Math.PI) / 4 + phase) * sw);
    m.uniforms.k.value = 0.7 + festivalAudio.kick() * 0.7;
  });
  return <mesh ref={r} position={position} geometry={beamGeo} material={m} scale={[width, length, width]} />;
}
