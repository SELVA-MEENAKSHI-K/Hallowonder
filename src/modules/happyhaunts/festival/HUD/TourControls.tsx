import { Button } from '@/components/ui/Button';
import { translate } from '@/lib/i18n';
import { useSettings } from '@/store/useSettings';

/** Opt-in auto-tour controls (D4): starting the tour never hides or disables the NavDock; stopping is always one tap away. */
export function TourControls({ tour, onStart, onStop }: { tour: boolean; onStart: () => void; onStop: () => void }) {
  const locale = useSettings((s) => s.locale);
  return tour ? (
    <Button variant="secondary" size="sm" onClick={onStop} data-testid="stop-tour">
      {translate('hhf.stopTour', locale)}
    </Button>
  ) : (
    <Button variant="secondary" size="sm" onClick={onStart} data-testid="start-tour">
      {translate('hhf.watchAll', locale)}
    </Button>
  );
}
