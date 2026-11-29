import { translate } from '@/lib/i18n';
import { useSettings } from '@/store/useSettings';
import type { GatewayInfo } from './gatewayData';

interface Props {
  /** Chapter index: 0 is the arrival square, 1 to 7 are the landmarks. */
  index: number;
  gateway: GatewayInfo | null;
  /** The nickname, never a real name. */
  nickname: string | undefined;
  /** The live line for this landmark, for example "3 friends made". */
  plaque: string;
  /** True while the camera is flying into a doorway. */
  entering: boolean;
  onOpen: (id: string) => void;
  /** Which side of the screen the landmark is on, so the card can sit on the other side. */
  landmarkSide: -1 | 1;
}

/**
 * Plain DOM over the 3D village: the page's one h1 with the greeting, and, at each landmark, a card with its name, a line about it,
 * what the explorer has done there so far, and a large "Open" button. The same information is drawn on the plaque in the scene.
 */
export function JourneyHud({ index, gateway, nickname, plaque, entering, onOpen, landmarkSide }: Props) {
  const locale = useSettings((s) => s.locale);
  const open = gateway ? translate('ww.open', locale).replace('{name}', gateway.name) : '';
  return (
    <>
      <div className="absolute left-2 top-2 max-w-[calc(100%-9.5rem)] sm:left-4 sm:top-3 sm:max-w-md">
        <div className="glass-dark pointer-events-auto rounded-3xl px-4 py-2.5">
          <h1 className="font-display text-xl font-extrabold leading-tight sm:text-2xl" data-testid="hub-title">
            {translate('ww.title', locale)}
          </h1>
          {index === 0 && (
            <>
              <p className="text-base font-semibold leading-snug">{translate('ww.hello', locale).replace('{name}', nickname ?? '')}</p>
              <p className="text-sm opacity-90">{translate('ww.hint', locale)}</p>
            </>
          )}
        </div>
      </div>
      {gateway && (
        <div className={`absolute inset-x-2 sm:w-[22rem] ${landmarkSide < 0 ? 'sm:left-auto sm:right-4' : 'sm:left-4 sm:right-auto'}`} style={{ bottom: 'calc(var(--tabs-h) + 5rem)' }}>
          <section aria-labelledby="ww-card-title" className="glass-dark pointer-events-auto p-3.5 sm:p-4" data-testid="gateway-card">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="text-4xl leading-none">
                {gateway.emoji}
              </span>
              <div className="min-w-0">
                <h2 id="ww-card-title" className="font-display text-xl font-extrabold leading-tight sm:text-2xl">
                  {gateway.name}
                </h2>
                <p className="hidden text-base leading-snug sm:block">{gateway.blurb}</p>
                <p className="font-semibold text-gold" data-testid="plaque-text">
                  {plaque}
                </p>
              </div>
            </div>
            <button type="button" className="btn btn-primary mt-3 w-full" onClick={() => onOpen(gateway.id)} disabled={entering} data-testid={`open-${gateway.id}`}>
              {open}
            </button>
          </section>
        </div>
      )}
    </>
  );
}
