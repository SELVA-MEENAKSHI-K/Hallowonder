import { translate, type TKey } from '@/lib/i18n';
import { useSettings } from '@/store/useSettings';
import { AREA_ORDER, type AreaId } from '../layout';

const AREA_KEY: Record<AreaId, TKey> = {
  festival: 'hhf.area.festival',
  dance: 'hhf.area.dance',
  singing: 'hhf.area.singing',
  garden: 'hhf.area.garden',
  finale: 'hhf.area.finale',
};

/**
 * Always-present, always-functional area switcher (E3/E4): tour or no tour, this never disables or hides.
 * Every button is a real, keyboard-reachable control with a 48px target and a visible focus ring.
 */
export function NavDock({ area, onGo }: { area: AreaId; onGo: (id: AreaId) => void }) {
  const locale = useSettings((s) => s.locale);
  return (
    <nav aria-label="Festival areas" className="pointer-events-auto glass-dark max-w-full overflow-x-auto p-1.5" data-testid="festival-nav">
      <div className="flex items-center gap-1.5">
        {AREA_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            className="chip min-h-[48px] shrink-0 whitespace-nowrap"
            aria-current={area === id ? 'step' : undefined}
            onClick={() => onGo(id)}
            data-testid={`area-${id}`}
            aria-label={translate('hhf.goTo', locale).replace('{area}', translate(AREA_KEY[id], locale))}
          >
            {translate(AREA_KEY[id], locale)}
          </button>
        ))}
      </div>
    </nav>
  );
}
