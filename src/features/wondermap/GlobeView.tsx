import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls, Stars } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { SceneCanvas, SceneFallback, useQuality } from '@/three/SceneCanvas';
import { latLonToVector3, lonLatToPixel, pointInPolygon } from '@/lib/geo';
import { useMotionOK, useSettings } from '@/store/useSettings';
import type { CountryCollection } from '@/services/content';
import type { CountryPick, MapDestination } from './types';

export interface GlobeHandle {
  zoom: (factor: number) => void;
  reset: () => void;
  focus: (lat: number, lon: number, dist?: number) => void;
}

const DEFAULT_VIEW = { lat: 40, lon: -30, dist: 3.1 };

/** Paints real country polygons onto an equirectangular canvas texture. */
export function paintGlobeTexture(countries: CountryCollection | null, width: number, highlight: Set<string>): HTMLCanvasElement {
  const w = width;
  const h = width / 2;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#a9d4ff');
  g.addColorStop(0.5, '#7fb7ff');
  g.addColorStop(1, '#a9d4ff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = w / 2048;
  for (let lon = -180; lon <= 180; lon += 30) {
    const [x] = lonLatToPixel(lon, 0, w, h);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const [, y] = lonLatToPixel(0, lat, w, h);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  if (countries) {
    ctx.lineJoin = 'round';
    for (const pass of ['land', 'border'] as const) {
      for (const f of countries.features) {
        const hl = highlight.has(f.properties.iso);
        const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        ctx.beginPath();
        for (const poly of polys)
          for (const ring of poly) {
            ring.forEach(([lon, lat], i) => {
              const [x, y] = lonLatToPixel(lon, lat, w, h);
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            });
            ctx.closePath();
          }
        if (pass === 'land') {
          ctx.fillStyle = hl ? '#8fe3c0' : '#ffe6c0';
          ctx.fill('evenodd');
        } else {
          ctx.strokeStyle = hl ? '#2fa07a' : '#d9a75e';
          ctx.lineWidth = hl ? (w / 2048) * 2 : w / 2048;
          ctx.stroke();
        }
      }
    }
  }
  return canvas;
}

function Globe({ countries, highlight, onPick, meshRef }: { countries: CountryCollection | null; highlight: Set<string>; onPick: (p: CountryPick) => void; meshRef: MutableRefObject<THREE.Mesh | null> }) {
  const q = useQuality();
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(paintGlobeTexture(countries, q.textureW, highlight));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [countries, q.textureW, highlight]);
  useEffect(() => () => tex.dispose(), [tex]);

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6 || !e.uv) return;
    e.stopPropagation();
    const lon = e.uv.x * 360 - 180;
    const lat = (e.uv.y - 0.5) * 180;
    const hit = countries?.features.find((f) => {
      const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
      return polys.some((p) => pointInPolygon(lon, lat, p as number[][][]));
    });
    onPick({ name: hit?.properties.name ?? 'The ocean', iso: hit?.properties.iso ?? '', lat, lon });
  };

  return (
    <mesh ref={meshRef} onClick={click} name="globe">
      <sphereGeometry args={[1, q.quality === 'high' ? 96 : 56, q.quality === 'high' ? 64 : 40]} />
      <meshStandardMaterial map={tex} roughness={0.85} metalness={0} />
    </mesh>
  );
}

function Marker({ position, color, size = 1, selected, label, onClick, occluder, showLabel, ariaLabel }: { position: THREE.Vector3; color: string; size?: number; selected?: boolean; label: string; onClick: () => void; occluder: MutableRefObject<THREE.Object3D | null>; showLabel?: boolean; ariaLabel: string }) {
  const g = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (g.current) g.current.lookAt(position.clone().multiplyScalar(2));
  }, [position]);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const k = useSettings.getState().calmMotion ? 1 : 1 + ((clock.elapsedTime * 0.8) % 1) * 1.2;
    ring.current.scale.setScalar(k);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = selected ? 0.9 : 0.5 * (useSettings.getState().calmMotion ? 1 : 2 - k / 1.1);
  });
  const s = (selected ? 1.5 : 1) * size;
  return (
    <group position={position}>
      <group ref={g}>
        <mesh position={[0, 0, 0.02 * s]}>
          <sphereGeometry args={[0.022 * s, 14, 10]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={hover || selected ? 2 : 1.2} />
        </mesh>
        <mesh position={[0, 0, 0.004]} rotation={[0, 0, 0]}>
          <cylinderGeometry args={[0.004 * s, 0.004 * s, 0.04 * s, 6]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh ref={ring} position={[0, 0, 0.003]}>
          <ringGeometry args={[0.03 * s, 0.036 * s, 28]} />
          <meshBasicMaterial color={color} transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh
          position={[0, 0, 0.02]}
          onClick={(e) => { e.stopPropagation(); if (e.delta <= 6) onClick(); }}
          onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
        >
          <sphereGeometry args={[0.07 * Math.max(size, 0.8), 10, 8]} />
          <meshBasicMaterial visible={false} />
        </mesh>
        {(showLabel || hover || selected) && (
          <Html position={[0, 0.0, 0.08]} center occlude={[occluder as MutableRefObject<THREE.Object3D>]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <span className="whitespace-nowrap rounded-full px-2.5 py-1 font-display text-xs font-extrabold shadow-lg" style={{ background: selected ? '#ffd24a' : '#fff', color: '#2a1b5e' }} aria-hidden="true" title={ariaLabel}>
              {label}
            </span>
          </Html>
        )}
      </group>
    </group>
  );
}

function CameraRig({ focusRef, apiRef }: { focusRef: MutableRefObject<{ dir: THREE.Vector3; dist: number } | null>; apiRef: MutableRefObject<GlobeHandle | null> }) {
  const { camera } = useThree();
  useEffect(() => {
    const clamp = (d: number) => Math.min(6, Math.max(1.6, d));
    const dirOf = (lat: number, lon: number) => latLonToVector3(lat, lon, 1).normalize();
    apiRef.current = {
      zoom: (f) => {
        focusRef.current = { dir: camera.position.clone().normalize(), dist: clamp(camera.position.length() * f) };
      },
      reset: () => {
        focusRef.current = { dir: dirOf(DEFAULT_VIEW.lat, DEFAULT_VIEW.lon), dist: DEFAULT_VIEW.dist };
      },
      focus: (lat, lon, dist = 2.2) => {
        focusRef.current = { dir: dirOf(lat, lon), dist: clamp(dist) };
      },
    };
  }, [camera, apiRef, focusRef]);
  useFrame((_, dt) => {
    const a = focusRef.current;
    if (!a) return;
    const calm = useSettings.getState().calmMotion;
    const k = calm ? 1 : 1 - Math.exp(-dt * 4.5);
    const curDist = camera.position.length();
    const curDir = camera.position.clone().normalize();
    const dir = curDir.lerp(a.dir, k).normalize();
    const dist = THREE.MathUtils.lerp(curDist, a.dist, k);
    camera.position.copy(dir.multiplyScalar(dist));
    camera.lookAt(0, 0, 0);
    if (curDir.angleTo(a.dir) < 0.003 && Math.abs(curDist - a.dist) < 0.01) focusRef.current = null;
  });
  return null;
}

function AutoRotate({ controls, enabled, focusRef }: { controls: MutableRefObject<OrbitControlsImpl | null>; enabled: boolean; focusRef: MutableRefObject<unknown> }) {
  useFrame(() => {
    if (controls.current) controls.current.autoRotate = enabled && !focusRef.current;
  });
  return null;
}

interface SceneProps {
  destinations: MapDestination[];
  selectedId: string | null;
  selectedCity: string | null;
  countries: CountryCollection | null;
  onSelect: (id: string) => void;
  onSelectCity: (destId: string, city: string) => void;
  onPickCountry: (p: CountryPick) => void;
  apiRef: MutableRefObject<GlobeHandle | null>;
}

function GlobeScene({ destinations, selectedId, selectedCity, countries, onSelect, onSelectCity, onPickCountry, apiRef }: SceneProps) {
  const q = useQuality();
  const motionOK = useMotionOK();
  const occluder = useRef<THREE.Object3D | null>(null);
  const focusRef = useRef<{ dir: THREE.Vector3; dist: number } | null>(null);
  const [idle, setIdle] = useState(true);
  const highlight = useMemo(() => new Set(destinations.map((d) => d.countryCode)), [destinations]);
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  // Test hook (only when localStorage "hw.e2e" is "1"): lets automated tests find markers on screen.
  useEffect(() => {
    if (localStorage.getItem('hw.e2e') !== '1') return;
    (window as unknown as Record<string, unknown>).__hwGlobe = {
      project: (lat: number, lon: number) => {
        const v = latLonToVector3(lat, lon, 1.005).project(camera);
        const r = gl.domElement.getBoundingClientRect();
        const facing = latLonToVector3(lat, lon, 1).dot(camera.position.clone().normalize()) > 0.2;
        return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, facing };
      },
      dist: () => camera.position.length(),
      pos: () => camera.position.toArray(),
    };
  }, [camera, gl]);

  useEffect(() => {
    camera.position.copy(latLonToVector3(DEFAULT_VIEW.lat, DEFAULT_VIEW.lon, DEFAULT_VIEW.dist));
    camera.lookAt(0, 0, 0);
  }, [camera]);

  const selected = destinations.find((d) => d.id === selectedId) ?? null;
  const idleTimer = useRef<ReturnType<typeof setTimeout>>();
  const wake = () => {
    focusRef.current = null;
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), 6000);
  };
  useEffect(() => () => clearTimeout(idleTimer.current), []);

  return (
    <>
      <color attach="background" args={['#1c1450']} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 3, 5]} intensity={1.6} color="#fff0d8" />
      <directionalLight position={[-5, -1, -3]} intensity={0.5} color="#b9a4ff" />
      <Stars radius={40} depth={20} count={Math.round(1800 * q.particles)} factor={3} fade speed={0.4} />
      <group>
        <Globe countries={countries} highlight={highlight} onPick={onPickCountry} meshRef={occluder as MutableRefObject<THREE.Mesh | null>} />
        <mesh scale={1.07}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshBasicMaterial color="#b9a4ff" transparent opacity={0.16} side={THREE.BackSide} depthWrite={false} />
        </mesh>
        <mesh scale={1.14}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshBasicMaterial color="#ffb3d1" transparent opacity={0.07} side={THREE.BackSide} depthWrite={false} />
        </mesh>
        {destinations.map((d) => (
          <Marker key={d.id} position={latLonToVector3(d.latitude, d.longitude, 1.005)} color={d.color} selected={d.id === selectedId} label={d.label} ariaLabel={`${d.label}, ${d.country}`} occluder={occluder} onClick={() => onSelect(d.id)} />
        ))}
        {selected?.cities.map((c) => (
          <Marker key={c.name} size={0.7} position={latLonToVector3(c.latitude, c.longitude, 1.005)} color="#ffffff" selected={c.name === selectedCity} label={c.name} ariaLabel={`City: ${c.name}`} occluder={occluder} showLabel onClick={() => onSelectCity(selected.id, c.name)} />
        ))}
      </group>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={1.55}
        maxDistance={6}
        rotateSpeed={0.55}
        zoomSpeed={0.7}
        autoRotateSpeed={0.35}
        onStart={wake}
      />
      <CameraRig focusRef={focusRef} apiRef={apiRef} />
      <AutoRotate controls={controlsRef} enabled={idle && motionOK && !selectedId} focusRef={focusRef} />
    </>
  );
}

export function GlobeView(props: SceneProps & { className?: string }) {
  return (
    <SceneCanvas
      className={props.className ?? 'h-[60vh] min-h-[360px]'}
      label="Interactive 3D globe. Drag to spin, pinch or scroll to zoom, and select a glowing marker to choose a destination. A list of destinations is available below."
      camera={{ position: [0, 0, 3.1], fov: 45 }}
      testId="globe"
      fallback={<SceneFallback emojis={['🌍', '🧭', '✨', '🎃']} text="3D is resting on this device. Use the destination list or the flat map to explore the world!" from="#2a1b6e" to="#4a7fd8" />}
    >
      <GlobeScene {...props} />
    </SceneCanvas>
  );
}
