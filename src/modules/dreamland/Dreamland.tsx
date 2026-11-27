import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { SceneCanvas, SceneFallback } from '@/three/SceneCanvas';
import { FantasyMapScene } from '@/three/scenes/FantasyMapScene';
import { useAmbient } from '@/three/useAmbient';
import { WonderMap, type MapView } from '@/features/wondermap/WonderMap';
import type { CalendarItem, CountryPick, MapDestination } from '@/features/wondermap/types';
import { CELEBRATION_INFO } from '@/features/destination/FactBadge';
import { TravelOverlay } from './TravelOverlay';
import { FANTASY_LOCATIONS } from '@/content/fantasy';
import { useDestinations } from '@/services/content';
import { useApp } from '@/store/useApp';
import { useMotionOK } from '@/store/useSettings';
import type { DestinationRecord } from '@/types';

type Section = 'wondermap' | 'islands';

function InfoPanel({ dest, city, onCity, onTravel, picked }: { dest: DestinationRecord | null; city: string | null; onCity: (name: string) => void; onTravel: () => void; picked: CountryPick | null }) {
  const progress = useApp((s) => (dest ? s.progress.destinations[dest.destinationId] : undefined));
  if (!dest) {
    return (
      <div className="panel p-5" data-testid="info-empty">
        <h2 className="text-2xl font-extrabold text-ink">🧭 Pick a destination</h2>
        {picked ? (
          <p className="mt-2">You tapped <strong>{picked.name}</strong>. We don’t have a festival story there yet, and that is okay! Many places celebrate in their own ways. Try one of the glowing markers or the buttons under the map.</p>
        ) : (
          <p className="mt-2">Spin the globe, then tap a glowing marker, a country with a green glow, or one of the destination buttons to learn how people celebrate there.</p>
        )}
        <p className="mt-3 text-sm">Remember: not every country celebrates Halloween. Some places have older festivals, and some have completely different ones, like Día de Muertos in Mexico.</p>
      </div>
    );
  }
  const kind = CELEBRATION_INFO[dest.celebrationKind];
  const sel = dest.cities.find((c) => c.name === city);
  return (
    <div className="panel space-y-3 p-5" data-testid="info-panel" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-sm font-bold uppercase tracking-widest text-violet">{dest.country}</p>
          <h2 className="text-3xl font-extrabold text-ink">{dest.city}</h2>
        </div>
        <span className="text-4xl" aria-hidden="true">{progress?.concluded ? '🏮' : progress ? '🧭' : '✨'}</span>
      </div>
      <p className="rounded-2xl bg-[#eee8ff] px-3 py-2 text-sm font-bold text-ink">{kind.emoji} {kind.label}</p>
      <p className="font-display text-lg font-extrabold text-ink">{dest.festivalName}</p>
      <p>{dest.celebrationKindNote}</p>
      <p className="text-sm"><strong>When:</strong> {dest.festivalDateInformation.summary}</p>
      <p className="text-sm text-violet"><strong>Map position:</strong> {dest.latitude.toFixed(2)}°, {dest.longitude.toFixed(2)}°</p>
      <div>
        <p className="label">Cities to explore</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cities">
          {dest.cities.map((c) => (
            <button key={c.name} role="radio" aria-checked={city === c.name} className="chip" onClick={() => onCity(c.name)} data-testid={`city-${c.name}`}>📍 {c.name}{c.primary ? ' ⭐' : ''}</button>
          ))}
        </div>
        {sel && <p className="mt-2 rounded-2xl bg-white p-3 text-sm" data-testid="city-info">{sel.note}</p>}
      </div>
      <Button onClick={onTravel} className="w-full text-lg" data-testid="travel">✈️ Travel to {dest.city}</Button>
      {progress && <p className="text-center text-sm font-semibold">{progress.concluded ? 'You finished this story. Visit again any time!' : `You have found ${progress.discoveries.length} of ${dest.discoveries.length} discoveries here.`}</p>}
    </div>
  );
}

export default function Dreamland() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const { status, destinations, reload, error, fromCache } = useDestinations();
  const [city, setCity] = useState<string | null>(null);
  const [picked, setPicked] = useState<CountryPick | null>(null);
  const [travel, setTravel] = useState<{ title: string; emoji: string; color: string } | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const motionOK = useMotionOK();
  const fantasyProgress = useApp((s) => s.progress.fantasyDiscoveries);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useAmbient('wonder');

  const tab = params.get('tab') ?? 'globe';
  const section: Section = tab === 'islands' ? 'islands' : 'wondermap';
  const view: MapView = tab === 'flat' ? 'flat' : tab === 'calendar' ? 'calendar' : 'globe';
  const selectedId = params.get('dest');
  const dest = destinations.find((d) => d.destinationId === selectedId) ?? null;

  useEffect(() => () => clearTimeout(timer.current), []);

  const setQuery = useCallback((next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v === null ? p.delete(k) : p.set(k, v)));
    setParams(p, { replace: true });
  }, [params, setParams]);

  const mapDests: MapDestination[] = useMemo(
    () => destinations.map((d) => ({ id: d.destinationId, label: d.city.split(',')[0], country: d.country, countryCode: d.countryCode, city: d.city, latitude: d.latitude, longitude: d.longitude, color: d.tint, cities: d.cities.map((c) => ({ name: c.name, latitude: c.latitude, longitude: c.longitude, primary: c.primary })) })),
    [destinations],
  );
  const calendar: CalendarItem[] = useMemo(
    () => destinations.map((d) => ({ id: d.destinationId, label: d.city.split(',')[0], festival: d.festivalName, color: d.tint, entries: d.festivalDateInformation.calendar })),
    [destinations],
  );

  const selectDest = (id: string) => {
    setCity(destinations.find((d) => d.destinationId === id)?.cities.find((c) => c.primary)?.name ?? null);
    setPicked(null);
    setQuery({ dest: id });
  };
  const pickCountry = (p: CountryPick) => {
    const hit = destinations.find((d) => d.countryCode === p.iso);
    if (hit) selectDest(hit.destinationId);
    else { setPicked(p); setQuery({ dest: null }); setCity(null); }
  };
  const doTravel = () => {
    if (!dest) return;
    setTravel({ title: `Flying to ${dest.city}…`, emoji: '✈️', color: dest.tint });
    timer.current = setTimeout(() => nav(`/dreamland/world/${dest.destinationId}`), motionOK ? 1300 : 250);
  };
  const visitFantasy = (id: string) => {
    const l = FANTASY_LOCATIONS.find((x) => x.id === id)!;
    setTravel({ title: `Heading to ${l.name}…`, emoji: l.emoji, color: l.palette.accent });
    timer.current = setTimeout(() => nav(`/dreamland/place/${id}`), motionOK ? 1000 : 250);
  };

  return (
    <PageShell moduleId="dreamland" subtitle="Visit five dreamy lands in the sky, or spin the WonderMap globe to discover how real communities around the world celebrate, remember and share happiness." wide>
      <div role="tablist" aria-label="Dreamland sections" className="mb-5 flex flex-wrap gap-2">
        <button role="tab" aria-selected={section === 'wondermap'} className={`btn btn-sm ${section === 'wondermap' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setQuery({ tab: 'globe' })} data-testid="section-wondermap">🌍 WonderMap: real celebrations</button>
        <button role="tab" aria-selected={section === 'islands'} className={`btn btn-sm ${section === 'islands' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setQuery({ tab: 'islands', dest: null })} data-testid="section-islands">🏝️ Dreamland islands</button>
      </div>

      {section === 'wondermap' && (
        <>
          {status === 'loading' && <Loader label="Unrolling the world map…" />}
          {status === 'error' && (
            <EmptyState emoji="📡" title="The map stories can’t load right now" text={`We couldn’t reach the travel stories${error ? ` (${error})` : ''}. If you are offline, reconnect and try again. Your saved things are safe.`} action={<Button onClick={reload} data-testid="retry-content">Try again</Button>} />
          )}
          {status === 'ready' && (
            <>
              {fromCache && <p role="status" className="mb-3 rounded-2xl bg-[#fff8ee] p-3 font-semibold text-ink">You are viewing saved stories from your last visit.</p>}
              <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <WonderMap
                  destinations={mapDests}
                  calendar={calendar}
                  selectedId={dest?.destinationId ?? null}
                  selectedCity={city}
                  view={view}
                  onView={(v) => setQuery({ tab: v })}
                  onSelect={selectDest}
                  onSelectCity={(id, c) => { if (id !== dest?.destinationId) selectDest(id); setCity(c); }}
                  onPickCountry={pickCountry}
                />
                <InfoPanel dest={dest} city={city} onCity={setCity} onTravel={doTravel} picked={picked} />
              </div>
            </>
          )}
        </>
      )}

      {section === 'islands' && (
        <div className="space-y-5">
          <SceneCanvas
            className="h-[58vh] min-h-[360px] overflow-hidden rounded-[28px]"
            label="A 3D map of five floating lands: Pumpkin Town, Friendship Forest, Candy Castle, Moonlight Garden and Rainbow Cloud Village. A list of the places is below."
            camera={{ position: [0, 5, 14], fov: 48 }}
            testId="fantasy-map"
            fallback={<SceneFallback emojis={['🎃', '🌳', '🏰', '🌙', '🌈']} text="3D is resting on this device. Choose a land from the list below!" />}
          >
            <FantasyMapScene onSelect={(l) => visitFantasy(l.id)} hoverId={hover} setHover={setHover} />
          </SceneCanvas>
          <p className="text-sm text-lavender">Drag to look around, then tap a land to visit it.</p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Dreamland places">
            {FANTASY_LOCATIONS.map((l) => {
              const count = fantasyProgress.filter((f) => f.startsWith(`${l.id}:`)).length;
              return (
                <li key={l.id}>
                  <button onClick={() => visitFantasy(l.id)} className="flex h-full w-full flex-col gap-2 rounded-[24px] p-4 text-left transition-transform hover:-translate-y-1" style={{ background: `linear-gradient(135deg, ${l.palette.light}, ${l.palette.ground})`, color: '#2a1b5e' }} data-testid={`place-${l.id}`}>
                    <span className="text-4xl" aria-hidden="true">{l.emoji}</span>
                    <span className="font-display text-2xl font-extrabold">{l.name}</span>
                    <span className="font-semibold">{l.tagline}</span>
                    <span className="text-sm font-bold">Discoveries: {count} of {l.objects.length}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <TravelOverlay open={!!travel} title={travel?.title ?? ''} emoji={travel?.emoji} color={travel?.color} />
    </PageShell>
  );
}
