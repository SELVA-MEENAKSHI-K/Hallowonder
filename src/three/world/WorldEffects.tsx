import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type { Quality } from '@/lib/device';

/**
 * Soft glow, a gentle vignette and filmic tone mapping. Bloom is what makes emissive lanterns and doorways shine.
 * Mount this only when `quality` is not 'low' (the low tier skips the composer and uses the renderer's own tone mapping).
 */
export function WorldEffects({ quality, bloom = 0.9 }: { quality: Quality; bloom?: number }) {
  const high = quality === 'high';
  return (
    <EffectComposer multisampling={high ? 2 : 0}>
      <Bloom intensity={high ? bloom * 1.1 : bloom} luminanceThreshold={0.82} luminanceSmoothing={0.35} mipmapBlur radius={0.75} />
      <Vignette eskil={false} offset={0.3} darkness={0.55} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
