import { useCallback, useEffect, useState } from 'react';
import type { ContentIndex, DestinationRecord } from '@/types';

/**
 * Destination content service. Destinations are JSON files in /content/destinations listed by index.json,
 * so adding a country means adding a file + an index entry, with no rebuild of the app.
 * Successful loads are cached in localStorage so that content still opens if the network drops later.
 */
const CACHE = 'hw.v1.content.';
const BASE = `${import.meta.env.BASE_URL}content/destinations`.replace(/\/{2,}/g, '/');

let memory: DestinationRecord[] | null = null;

async function fetchJson<T>(url: string): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctl.signal, cache: 'no-cache' });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(CACHE + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function writeCache(key: string, value: unknown) {
  try {
    localStorage.setItem(CACHE + key, JSON.stringify(value));
  } catch {
    /* cache is optional */
  }
}

export function isDestination(x: unknown): x is DestinationRecord {
  const d = x as DestinationRecord;
  return !!d && typeof d.destinationId === 'string' && Number.isFinite(d.latitude) && Number.isFinite(d.longitude) && Array.isArray(d.discoveries) && !!d.narrative && Array.isArray(d.verifiedSources);
}

export async function loadDestinations(force = false): Promise<{ list: DestinationRecord[]; fromCache: boolean }> {
  if (memory && !force) return { list: memory, fromCache: false };
  let fromCache = false;
  let index: ContentIndex;
  try {
    index = await fetchJson<ContentIndex>(`${BASE}/index.json`);
    writeCache('index', index);
  } catch (e) {
    const cached = readCache<ContentIndex>('index');
    if (!cached) throw e;
    index = cached;
    fromCache = true;
  }
  const settled = await Promise.allSettled(
    index.destinations.map(async (id) => {
      try {
        const d = await fetchJson<unknown>(`${BASE}/${encodeURIComponent(id)}.json`);
        if (!isDestination(d)) throw new Error(`Destination ${id} is not valid`);
        writeCache(id, d);
        return d;
      } catch (e) {
        const cached = readCache<unknown>(id);
        if (isDestination(cached)) {
          fromCache = true;
          return cached;
        }
        throw e;
      }
    }),
  );
  const list = settled.flatMap((s) => (s.status === 'fulfilled' ? [s.value] : []));
  if (!list.length) throw new Error('No destinations could be loaded.');
  memory = list;
  return { list, fromCache };
}

export interface DestinationsState {
  status: 'loading' | 'ready' | 'error';
  destinations: DestinationRecord[];
  fromCache: boolean;
  error?: string;
  reload: () => void;
}

export function useDestinations(): DestinationsState {
  const [state, setState] = useState<Omit<DestinationsState, 'reload'>>({ status: memory ? 'ready' : 'loading', destinations: memory ?? [], fromCache: false });
  const load = useCallback((force: boolean) => {
    setState((s) => ({ ...s, status: s.destinations.length ? 'ready' : 'loading', error: undefined }));
    loadDestinations(force)
      .then(({ list, fromCache }) => setState({ status: 'ready', destinations: list, fromCache }))
      .catch((e: unknown) => setState({ status: 'error', destinations: [], fromCache: false, error: e instanceof Error ? e.message : 'Unknown error' }));
  }, []);
  useEffect(() => {
    if (!memory) load(false);
  }, [load]);
  return { ...state, reload: () => load(true) };
}

/* ---------------- Natural Earth countries (GeoJSON) ---------------- */
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';
export type CountryCollection = FeatureCollection<Polygon | MultiPolygon, { name: string; iso: string }>;
let countriesPromise: Promise<CountryCollection> | null = null;
export function loadCountries(): Promise<CountryCollection> {
  if (!countriesPromise) {
    countriesPromise = fetchJson<CountryCollection>(`${import.meta.env.BASE_URL}data/countries.geojson`).catch((e) => {
      countriesPromise = null;
      throw e;
    });
  }
  return countriesPromise;
}
