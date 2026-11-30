/**
 * The rules of press-and-hold, with no React. Progress only counts while pressed, a very long frame counts as at most 0.1 s,
 * and the keys that count as "press" are the ones a button answers to.
 */
export interface HoldState {
  pressed: boolean;
  /** Seconds held in total. */
  seconds: number;
}

export const initialHold = (): HoldState => ({ pressed: false, seconds: 0 });
export const holdPress = (s: HoldState): HoldState => (s.pressed ? s : { ...s, pressed: true });
export const holdRelease = (s: HoldState): HoldState => (s.pressed ? { ...s, pressed: false } : s);

export function holdTick(s: HoldState, dt: number): HoldState {
  if (!s.pressed || !(dt > 0) || !Number.isFinite(dt)) return s;
  return { ...s, seconds: s.seconds + Math.min(0.1, dt) };
}

export const holdProgress = (s: HoldState, totalSeconds: number): number => (totalSeconds > 0 ? Math.min(1, s.seconds / totalSeconds) : 1);

/** The keys that start a hold on a button. */
export const isHoldKey = (key: string): boolean => key === ' ' || key === 'Spacebar' || key === 'Enter';
