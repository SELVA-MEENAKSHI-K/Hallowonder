import type { AtmoKey } from '@/three/world/atmosphere';

const key = (at: number, k: Omit<AtmoKey, 'at'>): AtmoKey => ({ at, ...k });

/**
 * Eight skies for the eight chapters: a pink and gold sunset at the arrival square, deepening through violet dusk and blue hour
 * to a starry night with a moon at the festival stage. Lantern glow does the warming as the light fades.
 */
export const VILLAGE_ATMO: AtmoKey[] = [
  // 0 Arrival: sunset
  key(0, { skyTop: '#3a2a8c', skyMid: '#e0609a', skyBottom: '#ffb070', fog: '#c0688c', fogNear: 30, fogFar: 120, hemiSky: '#ffd8c0', hemiGround: '#6a3a8a', hemiI: 0.95, key: '#ffc080', keyI: 1.7, keyPos: [-20, 10, 12], stars: 0.1, sun: { pos: [-48, 9, -80], color: '#ffd9a0', scale: 6, opacity: 1 } }),
  // 1 HappyHaunts: violet dusk
  key(1 / 7, { skyTop: '#241466', skyMid: '#8a3f9e', skyBottom: '#ff8aa0', fog: '#7a3f8c', fogNear: 26, fogFar: 110, hemiSky: '#f0c8e8', hemiGround: '#4a2a7a', hemiI: 0.85, key: '#ffb0a0', keyI: 1.4, keyPos: [-18, 7, 10], stars: 0.3, sun: { pos: [-52, 5, -80], color: '#ffb080', scale: 5.5, opacity: 1 } }),
  // 2 PumpkinFamilies: warm orange dusk
  key(2 / 7, { skyTop: '#2c1a6e', skyMid: '#b8455e', skyBottom: '#ff9a50', fog: '#a05070', fogNear: 26, fogFar: 105, hemiSky: '#ffd0a8', hemiGround: '#5a2a6a', hemiI: 0.8, key: '#ffa860', keyI: 1.3, keyPos: [16, 5, 10], stars: 0.35, sun: { pos: [36, 3, -84], color: '#ff9a50', scale: 5, opacity: 1 } }),
  // 3 Dreamland: blue hour, the moon rises
  key(3 / 7, { skyTop: '#0d1a5c', skyMid: '#2a4ea0', skyBottom: '#7aa8e0', fog: '#2a4a8a', fogNear: 22, fogFar: 100, hemiSky: '#bcd4ff', hemiGround: '#243a7a', hemiI: 0.75, key: '#b8d0ff', keyI: 1.1, keyPos: [-12, 14, 10], stars: 0.6, sun: { pos: [22, 26, -80], color: '#e8f0ff', scale: 3.6, opacity: 1 } }),
  // 4 Kindness: blue with a pink glow
  key(4 / 7, { skyTop: '#14104f', skyMid: '#6a3a9e', skyBottom: '#ff8ac0', fog: '#4a2a7a', fogNear: 20, fogFar: 95, hemiSky: '#e0c8ff', hemiGround: '#32207a', hemiI: 0.7, key: '#d8c0ff', keyI: 1.0, keyPos: [14, 15, 8], stars: 0.72, sun: { pos: [28, 30, -78], color: '#fff0f8', scale: 3.4, opacity: 1 } }),
  // 5 Studio: deep violet
  key(5 / 7, { skyTop: '#0a0840', skyMid: '#3a2a8c', skyBottom: '#7a5ad0', fog: '#2a1f6a', fogNear: 18, fogFar: 90, hemiSky: '#b8aaff', hemiGround: '#221a64', hemiI: 0.65, key: '#b8b0ff', keyI: 0.95, keyPos: [-10, 16, 8], stars: 0.88, sun: { pos: [-26, 32, -78], color: '#fff1c7', scale: 3.3, opacity: 1 } }),
  // 6 Memory Garden: night with a mint glow
  key(6 / 7, { skyTop: '#031a2e', skyMid: '#0b4a5a', skyBottom: '#2aa890', fog: '#0b3a50', fogNear: 16, fogFar: 85, hemiSky: '#a0e8e0', hemiGround: '#0a2a4a', hemiI: 0.6, key: '#a8f0e8', keyI: 0.9, keyPos: [12, 16, 6], stars: 0.95, sun: { pos: [-22, 34, -76], color: '#e8fff4', scale: 3.5, opacity: 1 } }),
  // 7 WonderFest: starry night
  key(1, { skyTop: '#02010f', skyMid: '#140a48', skyBottom: '#4a2a9c', fog: '#150d45', fogNear: 14, fogFar: 80, hemiSky: '#8f86ff', hemiGround: '#1a0f50', hemiI: 0.6, key: '#aab8ff', keyI: 0.9, keyPos: [-8, 18, 8], stars: 1, sun: { pos: [-12, 36, -70], color: '#fff1c7', scale: 4.6, opacity: 1 } }),
];
