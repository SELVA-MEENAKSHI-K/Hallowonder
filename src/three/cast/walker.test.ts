import { describe, expect, it } from 'vitest';
import { advanceWalker, makeWalker, stepWalker, type WalkPlan } from './walker';

type P = [number, number, number];
const square: P[] = [[0, 0, 0], [4, 0, 0], [4, 0, 4], [0, 0, 4]];
const plan = (over: Partial<WalkPlan> = {}): WalkPlan => ({ points: square, loop: true, pauseSec: 0, ...over });
const run = (s: ReturnType<typeof makeWalker>, p: WalkPlan, seconds: number, speed = 1, dt = 1 / 60) => {
  for (let t = 0; t < seconds; t += dt) stepWalker(s, p, dt, speed);
  return s;
};

describe('walker', () => {
  it('starts standing on the first waypoint, facing the second', () => {
    const s = makeWalker(plan());
    expect([s.x, s.y, s.z]).toEqual([0, 0, 0]);
    expect(s.heading).toBeCloseTo(Math.PI / 2, 9); // towards +x
    expect(s.phase).toBe('walk');
  });

  it('walks at the given speed', () => {
    const s = run(makeWalker(plan()), plan(), 2, 1.5);
    expect(s.walked).toBeCloseTo(3, 1);
    expect(s.x).toBeCloseTo(3, 1);
    expect(s.z).toBeCloseTo(0, 6);
  });

  it('reaches every waypoint exactly and never overshoots, even with a huge time step', () => {
    const p = plan({ loop: false });
    const s = makeWalker(p);
    stepWalker(s, p, 1000, 1); // one enormous step
    expect(s.done).toBe(true);
    expect([s.x, s.y, s.z]).toEqual([0, 0, 4]);
    expect(s.walked).toBeCloseTo(12, 6);
  });

  it('stands still at each waypoint for the pause time, then carries on', () => {
    const p = plan({ pauseSec: 2 });
    const s = makeWalker(p);
    run(s, p, 4.05, 1); // 4 s walks the whole first side
    expect(s.phase).toBe('pause');
    expect(s.at).toBe(1);
    const x = s.x;
    run(s, p, 1.5, 1);
    expect(s.phase).toBe('pause');
    expect(s.x).toBe(x);
    run(s, p, 0.7, 1); // the 2 s pause is over
    expect(s.phase).toBe('walk');
    expect(s.target).toBe(2);
  });

  it('turns to face the direction of travel, taking the short way round', () => {
    const p = plan();
    const s = makeWalker(p);
    run(s, p, 4.6, 1); // first corner passed, now walking along +z
    expect(s.heading).toBeCloseTo(0, 1);
    expect(Math.abs(s.heading)).toBeLessThan(Math.PI);
    run(s, p, 4, 1); // now 0.6 s into the third side, walking along -x, which faces -PI/2
    expect(s.heading).toBeCloseTo(-Math.PI / 2, 1);
  });

  it('loops back to the first waypoint when loop is on', () => {
    const p = plan({ loop: true });
    const s = run(makeWalker(p), p, 16.02, 1); // the perimeter is 16
    expect(s.done).toBe(false);
    expect(Math.hypot(s.x - 0, s.z - 0)).toBeLessThan(0.1);
  });

  it('stops at the last waypoint when loop is off, and stays there', () => {
    const p = plan({ loop: false });
    const s = run(makeWalker(p), p, 30, 1);
    expect(s.done).toBe(true);
    expect([s.x, s.z]).toEqual([0, 4]);
    run(s, p, 5, 1);
    expect([s.x, s.z]).toEqual([0, 4]);
  });

  it('interpolates height along a slope', () => {
    const p: WalkPlan = { points: [[0, 0, 0], [10, 5, 0]], loop: false, pauseSec: 0 };
    const s = run(makeWalker(p), p, 5, 1);
    expect(s.x).toBeCloseTo(5, 1);
    expect(s.y).toBeCloseTo(2.5, 1);
  });

  it('keeps a single waypoint still, and rejects an empty plan', () => {
    const p: WalkPlan = { points: [[1, 2, 3]], loop: true, pauseSec: 1 };
    const s = run(makeWalker(p), p, 5, 1);
    expect([s.x, s.y, s.z]).toEqual([1, 2, 3]);
    expect(s.done).toBe(true);
    expect(() => makeWalker({ points: [], loop: false, pauseSec: 0 })).toThrow();
  });

  it('changes the walker in place and returns it (no allocation in the render loop)', () => {
    const p = plan();
    const s = makeWalker(p);
    for (let k = 0; k < 500; k++) expect(stepWalker(s, p, 1 / 60, 1)).toBe(s);
  });

  it('ignores a zero speed or time step', () => {
    const p = plan();
    const s = makeWalker(p);
    stepWalker(s, p, 1, 0);
    stepWalker(s, p, 0, 1);
    stepWalker(s, p, -1, 1);
    expect(s.walked).toBe(0);
  });

  it('is deterministic, and an offset staggers two walkers on the same route', () => {
    const a = run(makeWalker(plan()), plan(), 3, 1);
    const b = run(makeWalker(plan()), plan(), 3, 1);
    expect({ x: a.x, z: a.z, h: a.heading }).toEqual({ x: b.x, z: b.z, h: b.heading });
    const late = makeWalker(plan(), 2, 1);
    expect(late.walked).toBeCloseTo(2, 1);
    const adv = advanceWalker(makeWalker(plan()), plan(), 2, 1);
    expect(adv.x).toBeCloseTo(late.x, 6);
  });
});
