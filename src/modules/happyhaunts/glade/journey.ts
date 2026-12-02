import type { CharacterDraft } from '../data';
import { BLANK_CHARACTER } from '@/content/characters';
import { DEFAULT_SHAPE } from '../sculpt/shape';
import { STATION_IDS, type StationId } from './gladeLayout';

/** A friend being made, as a draft plus the journey's own position. Pure: no React, no three.js. */
export interface JourneyState {
  draft: CharacterDraft;
  station: StationId;
  /** True once an egg has been chosen (the Pond, Tree, Floor and Meadow stay locked until then). */
  hatched: boolean;
  /** The id of a friend being edited (reusing the glade for an existing friend), or null for a brand-new one. */
  editingId: string | null;
}

/** A brand-new, unhatched draft, with a default shape so the sculpt station always has something sane to show. */
export function newJourney(): JourneyState {
  return { draft: { ...BLANK_CHARACTER(), shape: { ...DEFAULT_SHAPE } }, station: 'nest', hatched: false, editingId: null };
}

/** Re-enter the journey for an existing friend, starting at the Pond (their egg already hatched). */
export function journeyFor(draft: CharacterDraft, id: string): JourneyState {
  return { draft: { ...draft, shape: draft.shape ?? { ...DEFAULT_SHAPE } }, station: 'pond', hatched: true, editingId: id };
}

/** Stations before the egg hatches are locked, except the nest itself. */
export function stationLocked(state: JourneyState, id: StationId): boolean {
  return !state.hatched && id !== 'nest';
}

/** Moves to a station, unless it is locked. */
export function goToStation(state: JourneyState, id: StationId): JourneyState {
  return stationLocked(state, id) ? state : { ...state, station: id };
}

export function stationIndex(id: StationId): number {
  return STATION_IDS.indexOf(id);
}

/** Hatching unlocks every station and moves straight to the Pond, the natural next step. */
export function markHatched(state: JourneyState): JourneyState {
  return { ...state, hatched: true, station: 'pond' };
}

export function setDraft(state: JourneyState, draft: CharacterDraft): JourneyState {
  return { ...state, draft };
}
