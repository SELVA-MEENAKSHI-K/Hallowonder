import { locateInto, smootherstep, type Segment } from './chapters';
import type { V3 } from './rail';

/** One moment of the sky, light and fog. Keys are blended by scroll progress. Colours are '#rrggbb'. */
export interface AtmoKey {
  /** Chapter position on the scroll track, 0..1. Keys must be in ascending order. */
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
  /** Where the key light comes from (it always points at the world origin). */
  keyPos: V3;
  /** 0..1 star brightness. */
  stars: number;
  /** The sun or the moon: a soft glowing disc. */
  sun: { pos: V3; color: string; scale: number; opacity: number };
}

type Rgb = [number, number, number];

/** The colour fields, as numbers in 0..1 sRGB. Blending happens in sRGB, which is what artists expect when they pick colours. */
export interface AtmoState {
  skyTop: Rgb;
  skyMid: Rgb;
  skyBottom: Rgb;
  fog: Rgb;
  hemiSky: Rgb;
  hemiGround: Rgb;
  key: Rgb;
  sunColor: Rgb;
  fogNear: number;
  fogFar: number;
  hemiI: number;
  keyI: number;
  stars: number;
  sunScale: number;
  sunOpacity: number;
  keyPos: V3;
  sunPos: V3;
}

export interface CompiledAtmo {
  readonly n: number;
  readonly ats: number[];
  readonly keys: AtmoKey[];
  readonly rgb: Record<'skyTop' | 'skyMid' | 'skyBottom' | 'fog' | 'hemiSky' | 'hemiGround' | 'key' | 'sunColor', Rgb[]>;
  /** Reused by blendAtmo, so blending allocates nothing. */
  readonly seg: Segment;
}

export function hexToRgb(hex: string): Rgb {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`Invalid colour "${hex}". Use #rrggbb.`);
  const v = parseInt(m[1], 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

/** Validates the keys and converts colours to numbers once, outside the render loop. */
export function compileAtmo(input: readonly AtmoKey[]): CompiledAtmo {
  if (input.length === 0) throw new Error('Atmosphere needs at least one key.');
  const keys: AtmoKey[] = input.length >= 2 ? [...input] : [input[0], { ...input[0], at: 1 }];
  for (let i = 1; i < keys.length; i++) {
    if (!(keys[i].at >= keys[i - 1].at)) throw new Error('Atmosphere keys must be in ascending order of "at".');
  }
  const col = (f: (k: AtmoKey) => string) => keys.map((k) => hexToRgb(f(k)));
  return {
    n: keys.length,
    ats: keys.map((k) => k.at),
    keys,
    rgb: {
      skyTop: col((k) => k.skyTop),
      skyMid: col((k) => k.skyMid),
      skyBottom: col((k) => k.skyBottom),
      fog: col((k) => k.fog),
      hemiSky: col((k) => k.hemiSky),
      hemiGround: col((k) => k.hemiGround),
      key: col((k) => k.key),
      sunColor: col((k) => k.sun.color),
    },
    seg: { i: 0, t: 0 },
  };
}

export function makeAtmoState(): AtmoState {
  return {
    skyTop: [0, 0, 0], skyMid: [0, 0, 0], skyBottom: [0, 0, 0], fog: [0, 0, 0], hemiSky: [0, 0, 0], hemiGround: [0, 0, 0], key: [0, 0, 0], sunColor: [0, 0, 0],
    fogNear: 0, fogFar: 0, hemiI: 0, keyI: 0, stars: 0, sunScale: 1, sunOpacity: 0, keyPos: [0, 0, 0], sunPos: [0, 0, 0],
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function mixRgb(out: Rgb, list: Rgb[], i: number, t: number) {
  const a = list[i];
  const b = list[i + 1];
  out[0] = lerp(a[0], b[0], t);
  out[1] = lerp(a[1], b[1], t);
  out[2] = lerp(a[2], b[2], t);
}
function mixV3(out: V3, a: V3, b: V3, t: number) {
  out[0] = lerp(a[0], b[0], t);
  out[1] = lerp(a[1], b[1], t);
  out[2] = lerp(a[2], b[2], t);
}

/**
 * Blends the keys around progress `p` into `out`. Uses the same easing as the camera rail, so sky and camera move together.
 * Allocates nothing.
 */
export function blendAtmo(c: CompiledAtmo, p: number, out: AtmoState): AtmoState {
  const { i, t: lt } = locateInto(p, c.ats, c.seg);
  const t = smootherstep(lt);
  const a = c.keys[i];
  const b = c.keys[i + 1];
  mixRgb(out.skyTop, c.rgb.skyTop, i, t);
  mixRgb(out.skyMid, c.rgb.skyMid, i, t);
  mixRgb(out.skyBottom, c.rgb.skyBottom, i, t);
  mixRgb(out.fog, c.rgb.fog, i, t);
  mixRgb(out.hemiSky, c.rgb.hemiSky, i, t);
  mixRgb(out.hemiGround, c.rgb.hemiGround, i, t);
  mixRgb(out.key, c.rgb.key, i, t);
  mixRgb(out.sunColor, c.rgb.sunColor, i, t);
  out.fogNear = lerp(a.fogNear, b.fogNear, t);
  out.fogFar = lerp(a.fogFar, b.fogFar, t);
  out.hemiI = lerp(a.hemiI, b.hemiI, t);
  out.keyI = lerp(a.keyI, b.keyI, t);
  out.stars = lerp(a.stars, b.stars, t);
  out.sunScale = lerp(a.sun.scale, b.sun.scale, t);
  out.sunOpacity = lerp(a.sun.opacity, b.sun.opacity, t);
  mixV3(out.keyPos, a.keyPos, b.keyPos, t);
  mixV3(out.sunPos, a.sun.pos, b.sun.pos, t);
  return out;
}
