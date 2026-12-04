import { Button } from '@/components/ui/Button';
import { ActionDock, type DockAction } from '@/three/world/ActionDock';
import { translate } from '@/lib/i18n';
import { useSettings } from '@/store/useSettings';
import { useFestivalStore } from '../store';
import type { AreaId } from '../layout';
import { NavDock } from './NavDock';
import { TourControls } from './TourControls';
import { LyricsPanel } from './LyricsPanel';

export interface FestivalHUDProps {
  area: AreaId;
  onGoArea: (id: AreaId) => void;
  onBack: () => void;
  /** Keyboard/screen-reader twins for whatever the active area's 3D objects can do (A1). */
  actions: DockAction[];
}

/**
 * The plain-DOM HUD for the live festival: back button, mute, area nav (always present), tour
 * start/stop (D4), the lyrics panel during Singing Show/Finale, and the ActionDock twin list for
 * every pickable 3D object in the active area.
 */
export function FestivalHUD({ area, onGoArea, onBack, actions }: FestivalHUDProps) {
  const locale = useSettings((s) => s.locale);
  const muted = useFestivalStore((s) => s.muted);
  const toggleMute = useFestivalStore((s) => s.toggleMute);
  const tour = useFestivalStore((s) => s.tour);
  const startTour = useFestivalStore((s) => s.startTour);
  const stopTour = useFestivalStore((s) => s.stopTour);
  const ended = useFestivalStore((s) => s.ended);

  if (area === 'finale' && ended) {
    return (
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 text-center" data-testid="festival-ending">
        <div className="pointer-events-auto glass-dark max-w-md rounded-3xl p-6">
          <h2 className="font-display text-3xl font-extrabold text-ink">{translate('hhf.title', locale)}</h2>
          <p className="mt-2 text-lg">{translate('hhf.tagline', locale)}</p>
          <Button className="mt-4" onClick={startTour} data-testid="celebrate-again">
            <span aria-hidden="true">🎉</span> {translate('hhf.celebrateAgain', locale)}
          </Button>
        </div>
        <div className="pointer-events-auto">
          <NavDock area={area} onGo={onGoArea} />
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="pointer-events-none flex flex-wrap items-start justify-between gap-2 p-2 sm:p-4">
        <Button variant="secondary" size="sm" className="pointer-events-auto shrink-0" onClick={onBack} data-testid="festival-back">
          <span aria-hidden="true">←</span> <span className="hidden sm:inline">{translate('hhf.back', locale)}</span>
        </Button>
        <div className="pointer-events-auto flex flex-wrap justify-end gap-1.5 sm:gap-2">
          <TourControls tour={tour} onStart={startTour} onStop={stopTour} />
          <Button
            variant="ghost"
            size="sm"
            className="btn-icon shrink-0"
            onClick={toggleMute}
            aria-pressed={muted}
            aria-label={translate(muted ? 'hhf.unmute' : 'hhf.mute', locale)}
            data-testid="festival-mute"
          >
            <span aria-hidden="true">{muted ? '🔈' : '🔊'}</span>
          </Button>
          <div className="pointer-events-auto shrink-0">
            <ActionDock actions={actions} />
          </div>
        </div>
      </div>

      {(area === 'singing' || area === 'finale') && (
        <div className="world-hud-lyrics pointer-events-none flex justify-center px-2">
          <LyricsPanel active />
        </div>
      )}

      <div className="world-hud-bottom pointer-events-none flex justify-center px-2">
        <NavDock area={area} onGo={onGoArea} />
      </div>
    </div>
  );
}
