import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { GlobeView, type GlobeHandle } from './GlobeView';
import { FlatMap } from './FlatMap';
import { FestivalCalendar } from './FestivalCalendar';
import { loadCountries, type CountryCollection } from '@/services/content';
import type { CalendarItem, CountryPick, MapDestination } from './types';

export type MapView = 'globe' | 'flat' | 'calendar';

interface Props {
  destinations: MapDestination[];
  calendar: CalendarItem[];
  selectedId: string | null;
  selectedCity: string | null;
  view: MapView;
  onView: (v: MapView) => void;
  onSelect: (id: string) => void;
  onSelectCity: (destId: string, city: string) => void;
  onPickCountry: (p: CountryPick) => void;
}

const VIEWS: { id: MapView; label: string; emoji: string }[] = [
  { id: 'globe', label: '3D Globe', emoji: '🌍' },
  { id: 'flat', label: 'Flat map', emoji: '🗺️' },
  { id: 'calendar', label: 'Calendar', emoji: '📅' },
];

/**
 * WonderMap container. It only knows destinations as coordinates + labels. Stories live elsewhere.
 */
export function WonderMap({ destinations, calendar, selectedId, selectedCity, view, onView, onSelect, onSelectCity, onPickCountry }: Props) {
  const [countries, setCountries] = useState<CountryCollection | null>(null);
  const [geoError, setGeoError] = useState(false);
  const api = useRef<GlobeHandle | null>(null);

  const loadGeo = useCallback(() => {
    setGeoError(false);
    loadCountries().then(setCountries).catch(() => setGeoError(true));
  }, []);
  useEffect(loadGeo, [loadGeo]);

  // Move the globe whenever the selection or city changes.
  useEffect(() => {
    if (view !== 'globe') return;
    const d = destinations.find((x) => x.id === selectedId);
    if (!d) return;
    const city = d.cities.find((c) => c.name === selectedCity);
    const t = setTimeout(() => api.current?.focus(city?.latitude ?? d.latitude, city?.longitude ?? d.longitude, city ? 1.8 : 2.1), 80);
    return () => clearTimeout(t);
  }, [selectedId, selectedCity, destinations, view]);

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Map views" className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <button key={v.id} role="tab" id={`tab-${v.id}`} aria-selected={view === v.id} aria-controls="map-panel" onClick={() => onView(v.id)} className={`btn btn-sm ${view === v.id ? 'btn-primary' : 'btn-ghost'}`} data-testid={`view-${v.id}`}>
            <span aria-hidden="true">{v.emoji}</span> {v.label}
          </button>
        ))}
      </div>

      <div id="map-panel" role="tabpanel" aria-labelledby={`tab-${view}`}>
        {geoError && view !== 'calendar' && (
          <div role="alert" className="mb-3 flex flex-wrap items-center gap-3 rounded-2xl bg-[#fff8ee] p-3 text-ink" data-testid="geo-error">
            <span className="font-semibold">The country outlines could not load. Markers and the list still work.</span>
            <Button size="sm" variant="secondary" onClick={loadGeo}>Try again</Button>
          </div>
        )}
        {view === 'globe' && (
          <div className="relative">
            <GlobeView
              destinations={destinations}
              selectedId={selectedId}
              selectedCity={selectedCity}
              countries={countries}
              onSelect={onSelect}
              onSelectCity={onSelectCity}
              onPickCountry={onPickCountry}
              apiRef={api}
              className="h-[58vh] min-h-[340px] overflow-hidden rounded-[28px]"
            />
            <div className="absolute right-3 top-3 z-10 flex flex-col gap-2" role="group" aria-label="Globe controls">
              <Button variant="secondary" size="sm" className="btn-icon" onClick={() => api.current?.zoom(0.75)} aria-label="Zoom in" data-testid="globe-zoom-in">＋</Button>
              <Button variant="secondary" size="sm" className="btn-icon" onClick={() => api.current?.zoom(1.35)} aria-label="Zoom out" data-testid="globe-zoom-out">－</Button>
              <Button variant="secondary" size="sm" className="btn-icon" onClick={() => api.current?.reset()} aria-label="Reset the globe view" data-testid="globe-reset">🏠</Button>
            </div>
            <p className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-full bg-black/40 px-3 py-1 text-xs font-semibold backdrop-blur">Drag to spin · pinch or scroll to zoom · tap a glowing marker</p>
          </div>
        )}
        {view === 'flat' && <FlatMap destinations={destinations} selectedId={selectedId} selectedCity={selectedCity} onSelect={onSelect} onSelectCity={onSelectCity} />}
        {view === 'calendar' && <FestivalCalendar items={calendar} selectedId={selectedId} onSelect={onSelect} />}
      </div>

      <nav aria-label="Destinations (list version of the map)">
        <h3 className="sr-only">Destinations</h3>
        <ul className="flex flex-wrap gap-2" data-testid="destination-chips">
          {destinations.map((d) => (
            <li key={d.id}>
              <button onClick={() => onSelect(d.id)} aria-pressed={d.id === selectedId} className={`btn btn-sm ${d.id === selectedId ? 'btn-primary' : 'btn-ghost'}`} data-testid={`chip-${d.id}`}>
                <span className="h-3 w-3 rounded-full border border-white" style={{ background: d.color }} aria-hidden="true" />
                {d.label}, {d.country}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
