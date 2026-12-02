import type { AtmoKey } from '@/three/world/AtmosphereRig';

/**
 * Five keys, one per station, a warm dusk-to-moonlit gradient (never midnight-as-UI, only as sky). Blended by the
 * stations driver exactly like WonderWorld's village: each station gets its own gentle mood, friendlier as the
 * friend is made (nest: soft dawn mist; meadow: warm golden welcome).
 */
const key = (at: number, k: Omit<AtmoKey, 'at'>): AtmoKey => ({ at, ...k });

export const GLADE_ATMO: AtmoKey[] = [
  key(0, { skyTop: '#3a2a8c', skyMid: '#b282c0', skyBottom: '#ffc9a0', fog: '#9a6aa0', fogNear: 12, fogFar: 54, hemiSky: '#ffe0d0', hemiGround: '#4a2a7a', hemiI: 0.95, key: '#ffd3a0', keyI: 1.5, keyPos: [-8, 7, 6], stars: 0.2, sun: { pos: [-36, 14, -66], color: '#ffe0b0', scale: 4.6, opacity: 1 } }),
  key(0.25, { skyTop: '#2a1f78', skyMid: '#7a5ac0', skyBottom: '#ffd9c0', fog: '#8a6ab0', fogNear: 13, fogFar: 56, hemiSky: '#f0e0ff', hemiGround: '#3a2a74', hemiI: 0.9, key: '#ffcfb0', keyI: 1.4, keyPos: [6, 8, 4], stars: 0.35, sun: { pos: [20, 16, -70], color: '#ffe6c0', scale: 4.2, opacity: 1 } }),
  key(0.5, { skyTop: '#241a70', skyMid: '#6a4ec0', skyBottom: '#ffb3d1', fog: '#8858b0', fogNear: 13, fogFar: 56, hemiSky: '#ffe0f0', hemiGround: '#2e1f6e', hemiI: 0.9, key: '#ffb3d1', keyI: 1.45, keyPos: [4, 9, 6], stars: 0.45, sun: { pos: [8, 18, -72], color: '#ffd0e0', scale: 4, opacity: 1 } }),
  key(0.75, { skyTop: '#1c1468', skyMid: '#5a3ec0', skyBottom: '#ffd24a', fog: '#7a58b0', fogNear: 14, fogFar: 58, hemiSky: '#fff0c0', hemiGround: '#28206a', hemiI: 0.9, key: '#ffd24a', keyI: 1.5, keyPos: [-4, 10, 5], stars: 0.55, sun: { pos: [-10, 20, -74], color: '#ffe9a0', scale: 3.8, opacity: 1 } }),
  key(1, { skyTop: '#140e58', skyMid: '#4a3fb0', skyBottom: '#ffe9a0', fog: '#6a58a8', fogNear: 15, fogFar: 60, hemiSky: '#fff6d0', hemiGround: '#241e60', hemiI: 0.95, key: '#ffecb0', keyI: 1.6, keyPos: [0, 11, 6], stars: 0.6, sun: { pos: [0, 22, -76], color: '#fff0c0', scale: 4.4, opacity: 1 } }),
];
