import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { toWorld, type LandmarkSet } from './landmarkSet';

interface Props {
  set: LandmarkSet;
  /** The one landmark that is awake, or null. */
  awakeId: string | null;
  calm: boolean;
}

const damp = (cur: number, target: number, k: number) => cur + (target - cur) * k;

/**
 * Draws the seven landmarks. Each has one glowing part (it brightens as the landmark wakes) and one moving part (a weathervane,
 * a globe, balloons...). All of them share one solid mesh. A single warm light follows whichever landmark is awake.
 * Nothing is allocated per frame.
 */
export function Landmarks({ set, awakeId, calm }: Props) {
  const wake = useRef<number[]>([]);
  const glowMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const animMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const animMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const light = useRef<THREE.PointLight>(null);
  const lightK = useRef(0);
  const latest = useRef({ awakeId, calm });
  latest.current = { awakeId, calm };
  const ids = useMemo(() => set.items.map((i) => i.id), [set]);
  useEffect(() => {
    wake.current = set.items.map(() => 0);
  }, [set]);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const { awakeId: awake, calm: still } = latest.current;
    let lightTarget = 0;
    for (let i = 0; i < set.items.length; i++) {
      const it = set.items[i];
      const on = it.id === awake;
      const w = (wake.current[i] = damp(wake.current[i] ?? 0, on ? 1 : 0, 0.1));
      glowMats.current[i]?.color.setScalar(0.55 + 0.4 * w);
      const am = animMats.current[i];
      if (am) am.color.setScalar(0.8 + 0.4 * w);
      const m = animMeshes.current[i];
      if (m && !still) {
        switch (it.id) {
          case 'happyhaunts':
            m.rotation.y = t * (0.5 + 2.2 * w);
            break;
          case 'families': {
            const ph = (t * 0.35) % 1;
            m.position.y = it.pivot[1] + ph * 0.9;
            m.scale.setScalar(0.75 + ph * 0.7);
            if (am) am.opacity = (1 - ph) * (0.5 + 0.4 * w);
            break;
          }
          case 'dreamland':
            m.rotation.y = t * (0.25 + 1.7 * w);
            break;
          case 'kindness':
            m.position.y = it.pivot[1] + Math.sin(t * 1.1) * (0.12 + 0.22 * w);
            m.rotation.z = Math.sin(t * 0.8) * 0.04;
            break;
          case 'studio':
            m.position.y = it.pivot[1] + Math.sin(t * 1.3) * (0.1 + 0.28 * w);
            m.rotation.y = t * (0.3 + 1.1 * w);
            break;
          case 'memory':
            m.position.y = it.pivot[1] + Math.sin(t * 0.9) * (0.1 + 0.35 * w);
            break;
          case 'wonderfest':
            m.rotation.z = Math.sin(t * 2.4) * (0.015 + 0.03 * w);
            break;
        }
      }
      if (on) {
        lightTarget = 1;
        const l = light.current;
        if (l) {
          const [wx, wz] = toWorld(it.pose, it.door[0], it.door[2] * 0.95);
          l.position.set(wx, it.pose.y + 3.0, wz);
          l.color.copy(it.light);
        }
      }
    }
    lightK.current = damp(lightK.current, lightTarget, 0.1);
    if (light.current) light.current.intensity = 11 * lightK.current;
  });

  return (
    <>
      <mesh geometry={set.solid}>
        <meshStandardMaterial vertexColors roughness={0.85} flatShading side={THREE.DoubleSide} />
      </mesh>
      {set.items.map((it, i) => (
        <group key={ids[i]} position={[it.pose.x, it.pose.y, it.pose.z]} rotation={[0, it.pose.yaw, 0]}>
          {it.glow && (
            <mesh geometry={it.glow}>
              <meshBasicMaterial
                ref={(m) => {
                  glowMats.current[i] = m;
                }}
                vertexColors
                toneMapped={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}
          {it.anim && (
            <mesh
              ref={(m) => {
                animMeshes.current[i] = m;
              }}
              geometry={it.anim}
              position={it.pivot}
            >
              <meshBasicMaterial
                ref={(m) => {
                  animMats.current[i] = m;
                }}
                vertexColors
                toneMapped={false}
                side={THREE.DoubleSide}
                transparent={it.id === 'families'}
                opacity={it.id === 'families' ? 0.6 : 1}
                depthWrite={it.id !== 'families'}
              />
            </mesh>
          )}
        </group>
      ))}
      <pointLight ref={light} intensity={0} distance={15} decay={2} />
    </>
  );
}
