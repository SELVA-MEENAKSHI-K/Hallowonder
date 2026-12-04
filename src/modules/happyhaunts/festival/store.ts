import { create } from 'zustand';
import { festivalAudio } from '@/services/audio/festivalEngine';
import type { FestivalSongId } from '@/services/audio/festivalSongs';
import { AREA_ORDER, type AreaId } from './layout';

/**
 * Ephemeral playback/UI state for the Music Festival: which area is showing, is the auto-tour running,
 * is this module's own mute on, has the finale played through, and a `run` counter that forces the
 * finale to replay cleanly on "Celebrate again". Nothing here is persisted and nothing here is written
 * to `useApp`/the Repository — per the approved specification's D2, this module has no save path.
 */

const SONG_FOR_AREA: Record<AreaId, FestivalSongId> = {
  festival: 'festival',
  dance: 'dance',
  singing: 'singing',
  garden: 'garden',
  finale: 'finale',
};

/** How many bars of a 4/4 bar each area holds the auto-tour before advancing (mirrors the source's `TOUR_BARS`). */
const TOUR_BARS: Partial<Record<AreaId, number>> = { festival: 16, dance: 16, singing: 16, garden: 10 };

interface FestivalState {
  started: boolean;
  area: AreaId;
  tour: boolean;
  muted: boolean;
  ended: boolean;
  run: number;
  /** Enters the plaza and starts the arrival song. `tour=true` also starts the auto-tour immediately. */
  enter: (tour?: boolean) => void;
  /** Switches area and its song. `keepTour` preserves tour state (used by the tour's own auto-advance). */
  go: (area: AreaId, keepTour?: boolean) => void;
  startTour: () => void;
  stopTour: () => void;
  toggleMute: () => void;
  setEnded: (v: boolean) => void;
  /** Called every frame from the camera director: advances the tour by bar count, same as the source. */
  tickTour: () => void;
}

export const useFestivalStore = create<FestivalState>((set, get) => ({
  started: false,
  area: 'festival',
  tour: false,
  muted: false,
  ended: false,
  run: 0,
  enter(tour = false) {
    festivalAudio.init();
    set({ started: true, tour });
    get().go('festival', true);
  },
  go(area, keepTour = false) {
    festivalAudio.play(SONG_FOR_AREA[area]);
    set((s) => ({ area, ended: false, run: s.run + 1, tour: keepTour ? s.tour : false }));
  },
  startTour() {
    set({ tour: true });
    get().go('festival', true);
  },
  stopTour() {
    set({ tour: false });
  },
  toggleMute() {
    const m = !get().muted;
    festivalAudio.setMuted(m);
    set({ muted: m });
  },
  setEnded(v) {
    set({ ended: v });
  },
  tickTour() {
    const { tour, area } = get();
    const bars = TOUR_BARS[area];
    if (!tour || !bars) return;
    if (festivalAudio.beat() >= bars * 4) {
      const i = AREA_ORDER.indexOf(area);
      const next = AREA_ORDER[i + 1];
      if (next) get().go(next, true);
    }
  },
}));
