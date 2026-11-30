/**
 * The egg's rules, with no React and no three.js. Warmth only ever rises: there is no timer, no score and no way to fail.
 * About 2 seconds of holding, or 6 presses, are enough to hatch it.
 */
export type EggStage = 'choose' | 'warming' | 'cracked1' | 'cracked2' | 'hatched';

export interface EggState {
  /** A species id for the six ordinary eggs, or a starter key for a faraway egg. Null until one is chosen. */
  choice: string | null;
  /** 0 to 1. */
  warmth: number;
}

export const HOLD_SECONDS = 2;
export const PRESSES_NEEDED = 6;
const EPS = 1e-6;

export const initialEgg = (): EggState => ({ choice: null, warmth: 0 });

/** Picks an egg. Choosing starts it cold. */
export const chooseEgg = (_s: EggState, choice: string): EggState => ({ choice, warmth: 0 });

const raise = (s: EggState, amount: number): EggState => {
  if (!s.choice || !(amount > 0) || !Number.isFinite(amount)) return s;
  return { ...s, warmth: Math.min(1, +(s.warmth + amount).toFixed(6)) };
};

/** Holding for `dt` seconds. A very long frame counts as at most 0.1 s, so a hiccup never skips a stage. */
export const warmHold = (s: EggState, dt: number): EggState => raise(s, Math.min(0.1, Math.max(0, dt)) / HOLD_SECONDS);

/** One press of the button (or one tap on the egg). */
export const warmPress = (s: EggState): EggState => raise(s, 1 / PRESSES_NEEDED);

export function stageOf(s: EggState): EggStage {
  if (!s.choice) return 'choose';
  if (s.warmth >= 1 - EPS) return 'hatched';
  if (s.warmth >= 2 / 3 - EPS) return 'cracked2';
  if (s.warmth >= 1 / 3 - EPS) return 'cracked1';
  return 'warming';
}

export const warmthPercent = (s: EggState): number => Math.min(100, Math.floor(s.warmth * 100 + EPS));

/** What the live region says when the stage or the warmth changes. */
export function announce(s: EggState): string {
  switch (stageOf(s)) {
    case 'choose': return 'Choose an egg.';
    case 'warming': return `Egg warmed to ${warmthPercent(s)} percent.`;
    case 'cracked1': return 'The egg has a little crack.';
    case 'cracked2': return 'The egg is cracking open.';
    case 'hatched': return 'Hatched! Say hello to your new friend.';
  }
}
