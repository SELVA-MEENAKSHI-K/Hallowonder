/**
 * Chapter maths for scroll stories. Pure: no three.js, no React, no DOM, so it is unit tested.
 * `at` is where a chapter sits on the scroll track, from 0 (top) to 1 (bottom), in ascending order.
 */
export interface Chapter {
  id: string;
  label: string;
  at: number;
}

/** Where a progress value falls: segment `i` (between chapter i and i+1) and how far along it, `t` in 0..1. */
export interface Segment {
  i: number;
  t: number;
}

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Eases in and out with zero speed at both ends, so the camera settles on every chapter. */
export function smootherstep(t: number): number {
  const c = clamp01(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
}

/**
 * Finds the segment containing `p`, writing into `out` (no allocation, safe inside the render loop).
 * Progress outside the chapter range, or NaN, is clamped.
 */
export function locateInto(p: number, ats: readonly number[], out: Segment): Segment {
  const n = ats.length;
  if (n < 2) {
    out.i = 0;
    out.t = 0;
    return out;
  }
  const first = ats[0];
  const last = ats[n - 1];
  const c = Number.isNaN(p) || p < first ? first : p > last ? last : p;
  let i = 0;
  while (i < n - 2 && c > ats[i + 1]) i++;
  const span = ats[i + 1] - ats[i];
  out.i = i;
  out.t = span > 0 ? clamp01((c - ats[i]) / span) : 0;
  return out;
}

/** Convenience version of {@link locateInto} for code that is not per-frame. */
export function locate(p: number, ats: readonly number[]): Segment {
  return locateInto(p, ats, { i: 0, t: 0 });
}

/** Index of the chapter closest to `p`. A tie goes to the earlier chapter. */
export function chapterIndex(p: number, ats: readonly number[]): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < ats.length; i++) {
    const d = Math.abs(ats[i] - p);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

/** Evenly spaced chapters: the first at 0 and the last at 1 (a single chapter sits at 0). */
export function evenChapters(items: readonly { id: string; label: string }[]): Chapter[] {
  const n = items.length;
  return items.map((c, i) => ({ id: c.id, label: c.label, at: n > 1 ? i / (n - 1) : 0 }));
}

/**
 * The window scroll position at which the sticky stage shows progress `p`.
 * `trackTop` is the track's viewport-relative top, `stickyTop` the stage's sticky offset.
 */
export function scrollTarget(p: number, trackTop: number, trackHeight: number, stageHeight: number, stickyTop: number, scrollY: number): number {
  const range = Math.max(1, trackHeight - stageHeight);
  return trackTop + scrollY - stickyTop + clamp01(p) * range;
}
