export type Quality = 'high' | 'medium' | 'low';

export interface Capabilities {
  webgl: boolean;
  quality: Quality;
  coarsePointer: boolean;
  prefersReducedMotion: boolean;
}

let cached: Capabilities | null = null;

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function getCapabilities(): Capabilities {
  if (cached) return cached;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const coarsePointer = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const prefersReducedMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 4;
  const small = Math.min(window.screen.width, window.screen.height) < 600;
  let quality: Quality = 'high';
  if (mem <= 2 || cores <= 2) quality = 'low';
  else if (coarsePointer || small || mem <= 4 || cores <= 4) quality = 'medium';
  cached = { webgl: detectWebGL(), quality, coarsePointer, prefersReducedMotion };
  return cached;
}

export function qualityScale(q: Quality): { particles: number; dpr: [number, number]; shadows: boolean; antialias: boolean; textureW: number } {
  switch (q) {
    case 'high':
      return { particles: 1, dpr: [1, 1.5], shadows: false, antialias: true, textureW: 2048 };
    case 'medium':
      return { particles: 0.6, dpr: [1, 1.25], shadows: false, antialias: true, textureW: 1024 };
    default:
      return { particles: 0.3, dpr: [1, 1], shadows: false, antialias: false, textureW: 1024 };
  }
}
