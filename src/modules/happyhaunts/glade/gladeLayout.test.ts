import { describe, expect, it } from 'vitest';
import { gladeGround, gladeRailKeys, heroWaypoints, STATION_IDS, STATIONS, stationPose } from './gladeLayout';
import { goToStation, journeyFor, markHatched, newJourney, stationIndex, stationLocked } from './journey';

describe('glade layout', () => {
  it('places five stations, each about 9 units from the next along the arc', () => {
    expect(STATIONS).toHaveLength(5);
    expect(STATIONS.map((s) => s.id)).toEqual([...STATION_IDS]);
    for (let i = 1; i < STATIONS.length; i++) {
      const a = STATIONS[i - 1];
      const b = STATIONS[i];
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      expect(d).toBeGreaterThan(7.5);
      expect(d).toBeLessThan(10.5);
    }
  });

  it('is deterministic', () => {
    expect(stationPose(2)).toEqual(stationPose(2));
  });

  it('clamps an out-of-range index to a real station', () => {
    expect(stationPose(-5).id).toBe('nest');
    expect(stationPose(99).id).toBe('meadow');
  });

  it('gives the ground a finite height everywhere nearby', () => {
    for (const s of STATIONS) expect(Number.isFinite(gladeGround(s.x, s.z))).toBe(true);
    expect(Number.isFinite(gladeGround(Number.NaN, 0))).toBe(false); // NaN propagates; callers must not pass it
  });

  it('gives one rail key per station, in ascending order', () => {
    const ats = STATIONS.map((_, i) => i / (STATIONS.length - 1));
    const keys = gladeRailKeys(ats);
    expect(keys).toHaveLength(5);
    for (let i = 1; i < keys.length; i++) expect(keys[i].at).toBeGreaterThan(keys[i - 1].at);
  });

  it('gives the hero friend one waypoint per station, in order', () => {
    const wp = heroWaypoints();
    expect(wp).toHaveLength(5);
    wp.forEach((p) => p.forEach((n) => expect(Number.isFinite(n)).toBe(true)));
  });
});

describe('journey state', () => {
  it('starts at the nest, unhatched, with a default shape', () => {
    const j = newJourney();
    expect(j.station).toBe('nest');
    expect(j.hatched).toBe(false);
    expect(j.editingId).toBeNull();
    expect(j.draft.shape?.height).toBe(1);
  });

  it('locks every station except the nest before hatching', () => {
    const j = newJourney();
    expect(stationLocked(j, 'nest')).toBe(false);
    for (const id of ['pond', 'tree', 'floor', 'meadow'] as const) expect(stationLocked(j, id)).toBe(true);
  });

  it('does not move to a locked station', () => {
    const j = newJourney();
    expect(goToStation(j, 'pond').station).toBe('nest');
  });

  it('unlocks every station and jumps to the pond once hatched', () => {
    const hatched = markHatched(newJourney());
    expect(hatched.hatched).toBe(true);
    expect(hatched.station).toBe('pond');
    for (const id of ['nest', 'pond', 'tree', 'floor', 'meadow'] as const) expect(stationLocked(hatched, id)).toBe(false);
    expect(goToStation(hatched, 'meadow').station).toBe('meadow');
  });

  it('re-entering for an existing friend starts hatched, at the pond', () => {
    const j = journeyFor({ ...newJourney().draft, name: 'Echo' }, 'ch_1');
    expect(j.hatched).toBe(true);
    expect(j.station).toBe('pond');
    expect(j.editingId).toBe('ch_1');
  });

  it('station order matches the glade layout', () => {
    expect(stationIndex('nest')).toBe(0);
    expect(stationIndex('meadow')).toBe(4);
  });
});
