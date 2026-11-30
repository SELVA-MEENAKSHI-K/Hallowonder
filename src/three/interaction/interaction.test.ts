import { describe, expect, it } from 'vitest';
import { dragDown, dragMove, dragUp, idleDrag } from './dragCore';
import { holdPress, holdProgress, holdRelease, holdTick, initialHold, isHoldKey } from './holdCore';
import { settled, springStep, type Spring } from './snapCore';

describe('drag rules', () => {
  it('a press that barely moves and lets go is a click, not a drag', () => {
    let s = dragDown(100, 100);
    s = dragMove(s, 102, 101);
    expect(s.phase).toBe('down');
    expect(s.ddx).toBe(0);
    const r = dragUp(s);
    expect(r.wasClick).toBe(true);
    expect(r.wasDrag).toBe(false);
    expect(r.state).toEqual(idleDrag);
  });

  it('leaving the dead zone starts a drag that reports the whole distance first, then the steps', () => {
    let s = dragDown(0, 0);
    s = dragMove(s, 0, -20);
    expect(s.phase).toBe('dragging');
    expect(s.ddy).toBe(-20);
    s = dragMove(s, 0, -25);
    expect(s.ddy).toBe(-5);
    expect(s.dy).toBe(-25);
    const r = dragUp(s);
    expect(r.wasDrag).toBe(true);
    expect(r.wasClick).toBe(false);
  });

  it('coming back inside the dead zone after dragging is still a drag', () => {
    let s = dragDown(0, 0);
    s = dragMove(s, 30, 0);
    s = dragMove(s, 1, 0);
    expect(s.phase).toBe('dragging');
  });

  it('does nothing when idle and shrugs off bad numbers', () => {
    expect(dragMove(idleDrag, 5, 5)).toBe(idleDrag);
    const s = dragMove(dragDown(NaN, Infinity), NaN, 10);
    expect(Number.isFinite(s.dx + s.dy + s.ddx + s.ddy)).toBe(true);
  });

  it('the dead zone can be changed', () => {
    expect(dragMove(dragDown(0, 0), 10, 0, 20).phase).toBe('down');
    expect(dragMove(dragDown(0, 0), 10, 0, 5).phase).toBe('dragging');
  });
});

describe('hold rules', () => {
  it('counts only while pressed', () => {
    let s = initialHold();
    s = holdTick(s, 0.05);
    expect(s.seconds).toBe(0);
    s = holdPress(s);
    s = holdTick(s, 0.05);
    s = holdTick(s, 0.05);
    expect(s.seconds).toBeCloseTo(0.1, 6);
    s = holdRelease(s);
    s = holdTick(s, 0.05);
    expect(s.seconds).toBeCloseTo(0.1, 6);
  });

  it('a very long frame counts as at most 0.1 s, and bad time steps count as nothing', () => {
    let s = holdPress(initialHold());
    s = holdTick(s, 5);
    expect(s.seconds).toBeCloseTo(0.1, 6);
    for (const dt of [NaN, -1, 0, Infinity]) expect(holdTick(s, dt).seconds).toBe(s.seconds);
  });

  it('reports progress from 0 to 1 and never beyond', () => {
    let s = holdPress(initialHold());
    for (let i = 0; i < 100; i++) s = holdTick(s, 0.05);
    expect(holdProgress(s, 2)).toBe(1);
    expect(holdProgress(initialHold(), 2)).toBe(0);
    expect(holdProgress(s, 0)).toBe(1);
  });

  it('Space and Enter hold a button, other keys do not', () => {
    expect(isHoldKey(' ')).toBe(true);
    expect(isHoldKey('Enter')).toBe(true);
    expect(isHoldKey('a')).toBe(false);
    expect(isHoldKey('Tab')).toBe(false);
  });

  it('pressing twice or releasing twice changes nothing more', () => {
    const p = holdPress(initialHold());
    expect(holdPress(p)).toBe(p);
    expect(holdRelease(initialHold())).toEqual(initialHold());
  });
});

describe('spring rules', () => {
  const run = (target: number, dt: number, steps: number, start: Spring = { x: 0, v: 0 }) => {
    let s = start;
    let peak = s.x;
    for (let i = 0; i < steps; i++) {
      s = springStep(s, target, dt);
      peak = Math.max(peak, s.x);
    }
    return { s, peak };
  };

  it('settles on the target', () => {
    const { s } = run(1, 1 / 60, 240);
    expect(settled(s, 1)).toBe(true);
  });

  it('overshoots only a little, so it feels springy and not wild', () => {
    const { peak } = run(1, 1 / 60, 240);
    expect(peak).toBeLessThan(1.2);
    expect(peak).toBeGreaterThan(1.0);
  });

  it('does not blow up on a slow frame', () => {
    const { s } = run(1, 1, 60);
    expect(Number.isFinite(s.x)).toBe(true);
    expect(Math.abs(s.x)).toBeLessThan(5);
    const slowThenFast = run(1, 0.5, 200);
    expect(settled(slowThenFast.s, 1)).toBe(true);
  });

  it('ignores a target that is not a number and bad time steps', () => {
    const s: Spring = { x: 0.3, v: 0 };
    expect(springStep(s, NaN, 0.016)).toBe(s);
    expect(springStep(s, 1, NaN)).toEqual({ x: 0.3, v: 0 + (1 - 0.3) * 140 * 0 });
  });

  it('can start away from the target on either side', () => {
    expect(settled(run(0, 1 / 60, 300, { x: 5, v: 0 }).s, 0)).toBe(true);
    expect(settled(run(2, 1 / 60, 300, { x: -4, v: 3 }).s, 2)).toBe(true);
  });
});
