import { useEffect, useRef, useState } from 'react';
import maplibregl, { type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { MapDestination } from './types';
import { useSettings } from '@/store/useSettings';

/**
 * MapLibre GL flat map.
 * Layers: pastel background → local Natural Earth GeoJSON countries (always available, works offline)
 * → OpenStreetMap-compatible raster tiles on top (when the network allows).
 */
const OSM_TILES = (import.meta.env.VITE_MAP_TILES_URL as string | undefined) || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function buildStyle(codes: string[], base: string): StyleSpecification {
  return {
    version: 8,
    sources: {
      countries: { type: 'geojson', data: `${base}data/countries.geojson` },
      osm: { type: 'raster', tiles: [OSM_TILES], tileSize: 256, maxzoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors' },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#a9d4ff' } },
      { id: 'countries-fill', type: 'fill', source: 'countries', paint: { 'fill-color': '#ffe6c0', 'fill-outline-color': '#d9a75e' } },
      { id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-opacity': 0.92 } },
      { id: 'dest-countries', type: 'fill', source: 'countries', filter: ['in', ['get', 'iso'], ['literal', codes]], paint: { 'fill-color': '#8fe3c0', 'fill-opacity': 0.28 } },
      { id: 'dest-outline', type: 'line', source: 'countries', filter: ['in', ['get', 'iso'], ['literal', codes]], paint: { 'line-color': '#2fa07a', 'line-width': 1.5 } },
    ],
  };
}

interface Props {
  destinations: MapDestination[];
  selectedId: string | null;
  selectedCity: string | null;
  onSelect: (id: string) => void;
  onSelectCity: (destId: string, city: string) => void;
  className?: string;
}

function markerEl(label: string, color: string, selected: boolean, small = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.title = label;
  b.dataset.testid = small ? 'flat-city' : 'flat-marker';
  const s = small ? 18 : selected ? 34 : 28;
  b.style.cssText = `width:${s}px;height:${s}px;border-radius:50%;border:3px solid #fff;background:${color};box-shadow:0 0 0 ${selected ? 5 : 0}px rgba(255,210,74,.8),0 3px 10px rgba(0,0,0,.35);cursor:pointer;padding:0;min-width:${small ? 28 : 36}px;min-height:${small ? 28 : 36}px;background-clip:content-box;`;
  return b;
}

export function FlatMap({ destinations, selectedId, selectedCity, onSelect, onSelectCity, className = 'h-[60vh] min-h-[360px]' }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'tiles-failed' | 'failed'>('loading');
  const [online, setOnline] = useState(navigator.onLine);
  const calm = useSettings((s) => s.calmMotion);
  const cb = useRef({ onSelect, onSelectCity });
  cb.current = { onSelect, onSelectCity };

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  // create map once
  useEffect(() => {
    if (!host.current) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: host.current,
        style: buildStyle(destinations.map((d) => d.countryCode), import.meta.env.BASE_URL),
        center: [-20, 38],
        zoom: window.innerWidth < 640 ? 0.6 : 1.4,
        minZoom: 0.3,
        maxZoom: 14,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
      });
    } catch (e) {
      console.warn('MapLibre could not start', e);
      setStatus('failed');
      return;
    }
    mapRef.current = map;
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
    map.on('load', () => setStatus((s) => (s === 'loading' ? 'ready' : s)));
    map.on('error', (e) => {
      const msg = String((e as { error?: Error }).error?.message ?? '');
      if (/tile|Failed to fetch|NetworkError|AJAXError|load/i.test(msg)) setStatus((s) => (s === 'failed' ? s : 'tiles-failed'));
    });
    return () => {
      markers.current.forEach((m) => m.remove());
      markers.current = [];
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markers.current.forEach((m) => m.remove());
    markers.current = [];
    destinations.forEach((d) => {
      const el = markerEl(`${d.label}, ${d.country}`, d.color, d.id === selectedId);
      el.addEventListener('click', (ev) => { ev.stopPropagation(); cb.current.onSelect(d.id); });
      markers.current.push(new maplibregl.Marker({ element: el }).setLngLat([d.longitude, d.latitude]).addTo(map));
    });
    const sel = destinations.find((d) => d.id === selectedId);
    sel?.cities.forEach((c) => {
      const el = markerEl(`City: ${c.name}`, c.name === selectedCity ? '#ffd24a' : '#ffffff', c.name === selectedCity, true);
      el.addEventListener('click', (ev) => { ev.stopPropagation(); cb.current.onSelectCity(sel.id, c.name); });
      const pop = new maplibregl.Popup({ offset: 14, closeButton: false, closeOnClick: false }).setText(c.name);
      markers.current.push(new maplibregl.Marker({ element: el }).setLngLat([c.longitude, c.latitude]).setPopup(pop).addTo(map));
      pop.addTo(map).setLngLat([c.longitude, c.latitude]);
    });
  }, [destinations, selectedId, selectedCity, status]);

  // fly to selection
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const d = destinations.find((x) => x.id === selectedId);
    if (!d) return;
    const city = d.cities.find((c) => c.name === selectedCity);
    const opts = { essential: false, duration: calm ? 0 : 1400 };
    if (city) map.flyTo({ center: [city.longitude, city.latitude], zoom: 9.5, ...opts });
    else map.flyTo({ center: [d.longitude, d.latitude], zoom: window.innerWidth < 640 ? 3.2 : 4.2, ...opts });
  }, [selectedId, selectedCity, destinations, calm]);

  const showNotice = !online || status === 'tiles-failed';
  return (
    <div className={`relative overflow-hidden rounded-[28px] ${className}`} data-testid="flat-map" data-status={status}>
      <div ref={host} className="absolute inset-0" role="application" aria-label="Flat world map. Use the plus and minus buttons or pinch to zoom. Select a marker to choose a destination." />
      {status === 'loading' && (
        <div className="absolute inset-0 grid place-items-center bg-[#a9d4ff]/80 text-ink" role="status"><span className="shimmer rounded-full px-5 py-2 font-display font-bold">Unfolding the map…</span></div>
      )}
      {status === 'failed' && (
        <div className="absolute inset-0 grid place-items-center bg-[#2a1b6e] p-6 text-center" role="alert">
          <p className="max-w-sm font-semibold">The flat map could not start on this device. The globe and the destination list still work!</p>
        </div>
      )}
      {showNotice && status !== 'failed' && (
        <p role="status" className="absolute inset-x-3 bottom-8 z-10 rounded-2xl bg-[#fff8ee] p-3 text-center text-sm font-bold text-ink shadow-lg" data-testid="offline-notice">
          {online ? 'Some map pictures could not load right now.' : 'You seem to be offline.'} The simple country map is still here, so you can keep exploring!
        </p>
      )}
    </div>
  );
}
