import { create } from 'zustand';
import type { Locale } from '@/types';
import { getCapabilities } from '@/lib/device';

interface SettingsState {
  sound: boolean;
  calmMotion: boolean;
  locale: Locale;
  setSound: (v: boolean) => void;
  setCalmMotion: (v: boolean) => void;
  setLocale: (v: Locale) => void;
}

const KEY = 'hw.v1.settings';
function load(): Pick<SettingsState, 'sound' | 'calmMotion' | 'locale'> {
  const caps = typeof window !== 'undefined' ? getCapabilities() : null;
  const base = { sound: false, calmMotion: !!caps?.prefersReducedMotion, locale: 'en' as Locale };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...base, ...JSON.parse(raw) };
  } catch {
    /* ignore corrupt settings */
  }
  return base;
}
const persist = (s: SettingsState) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ sound: s.sound, calmMotion: s.calmMotion, locale: s.locale }));
  } catch {
    /* storage blocked: settings stay in memory */
  }
};

export const useSettings = create<SettingsState>()((set, get) => ({
  ...load(),
  setSound: (sound) => {
    set({ sound });
    persist(get());
  },
  setCalmMotion: (calmMotion) => {
    set({ calmMotion });
    persist(get());
  },
  setLocale: (locale) => {
    set({ locale });
    document.documentElement.lang = locale;
    persist(get());
  },
}));

/** True when non-essential animation is allowed. */
export function useMotionOK(): boolean {
  return !useSettings((s) => s.calmMotion);
}
