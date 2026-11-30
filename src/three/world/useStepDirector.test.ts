import { describe, expect, it } from 'vitest';
import { chapterIndex, evenChapters, locate } from './chapters';
import { damp } from './damp';
import { stepTarget } from './useStepDirector';

describe('stepTarget', () => {
  it('keeps a valid station as it is', () => {
    for (let i = 0; i < 5; i++) expect(stepTarget(i, 5)).toBe(i);
  });

  it('stays inside the list', () => {
    expect(stepTarget(-1, 5)).toBe(0);
    expect(stepTarget(5, 5)).toBe(4);
    expect(stepTarget(99, 5)).toBe(4);
  });

  it('turns anything that is not a whole station into a valid one', () => {
    expect(stepTarget(Number.NaN, 5)).toBe(0);
    expect(stepTarget(Number.POSITIVE_INFINITY, 5)).toBe(0);
    expect(stepTarget(2.4, 5)).toBe(2);
    expect(stepTarget(2.6, 5)).toBe(3);
    expect(stepTarget('3' as unknown as number, 5)).toBe(0);
  });

  it('copes with an empty list', () => {
    expect(stepTarget(3, 0)).toBe(0);
  });
});

describe('stations on the camera rail', () => {
  const stations = evenChapters([
    { id: 'nest', label: 'Egg Nest' },
    { id: 'pond', label: 'Moonclay Pond' },
    { id: 'tree', label: 'Costume Tree' },
    { id: 'floor', label: 'Dance Floor' },
    { id: 'meadow', label: 'Friendship Meadow' },
  ]);
  const ats = stations.map((s) => s.at);

  it('puts every station exactly on a rail key, so the camera rests on it', () => {
    ats.forEach((at, i) => {
      expect(chapterIndex(at, ats)).toBe(i);
      expect(locate(at, ats).t === 0 || locate(at, ats).t === 1).toBe(true);
    });
  });

  it('glides to the next station in about 0.7 seconds at the smoother rate, and is still while resting', () => {
    // the stage's ProgressSmoother damps at 4.5 per second
    const dt = 1 / 60;
    let smooth = ats[0];
    for (let f = 0; f < Math.round(0.7 / dt); f++) smooth = damp(smooth, ats[1], 4.5, dt);
    expect(Math.abs(ats[1] - smooth)).toBeLessThan((ats[1] - ats[0]) * 0.06);
    // and it has settled in a second
    for (let f = 0; f < Math.round(0.3 / dt); f++) smooth = damp(smooth, ats[1], 4.5, dt);
    expect(Math.abs(ats[1] - smooth)).toBeLessThan((ats[1] - ats[0]) * 0.02);
    // at rest it does not move
    const rest = damp(ats[1], ats[1], 4.5, dt);
    expect(rest).toBeCloseTo(ats[1], 10);
  });

  it('never skips a station in the index while gliding across several', () => {
    // from the nest to the meadow, the nearest station passes through every one in between
    const seen = new Set<number>();
    const dt = 1 / 60;
    let smooth = ats[0];
    for (let f = 0; f < 120; f++) {
      smooth = damp(smooth, ats[4], 4.5, dt);
      seen.add(chapterIndex(smooth, ats));
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4]);
  });
});
