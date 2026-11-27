import { useRef, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing';
import * as THREE from 'three';
import type { MotionValue } from 'framer-motion';
import { PORTAL } from '@/lib/terrain';
import type { Quality } from '@/lib/device';

const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Cinematic post stack. Order matters: Bloom (HDR) → Depth of Field → Vignette → filmic tone mapping.
 * Depth of Field is high-quality only; low-quality devices skip the whole composer (see Welcome).
 */
export function HomeEffects({ quality, progress }: { quality: Quality; progress: MotionValue<number> }) {
  const dof = useRef<DepthOfFieldEffect>(null);
  useFrame(() => {
    const d = dof.current;
    if (!d?.target) return;
    // Keep the focus on whatever the camera is walking towards: the friends at first, the portal at the end.
    const e = ease(THREE.MathUtils.clamp(progress.get(), 0, 1));
    d.target.set(THREE.MathUtils.lerp(0, PORTAL.x, e), THREE.MathUtils.lerp(2.4, PORTAL.y, e), THREE.MathUtils.lerp(2, PORTAL.z, e));
  });

  const high = quality === 'high';
  const effects: ReactElement[] = [
    <Bloom key="bloom" intensity={high ? 1.15 : 0.95} luminanceThreshold={0.8} luminanceSmoothing={0.35} mipmapBlur radius={0.78} />,
  ];
  if (high) effects.push(<DepthOfField key="dof" ref={dof} target={[0, 2.4, 2]} worldFocusRange={11} bokehScale={2.4} resolutionScale={0.5} />);
  effects.push(<Vignette key="vig" eskil={false} offset={0.3} darkness={0.72} />);
  effects.push(<ToneMapping key="tone" mode={ToneMappingMode.ACES_FILMIC} />);

  return <EffectComposer multisampling={high ? 2 : 0}>{effects}</EffectComposer>;
}
