import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { translate } from '@/lib/i18n';
import { useSettings } from '@/store/useSettings';

export interface DockAction {
  id: string;
  label: string;
  /** Section heading inside the panel. */
  group?: string;
  hint?: string;
  onPress?: () => void;
  /** Renders a real link instead of a button. */
  to?: string;
  pressed?: boolean;
  disabled?: boolean;
}

/**
 * The keyboard and screen-reader twin of the 3D scene: everything that can be done by touching an object in 3D is
 * listed here as a real button or link. Focusing or hovering an item reports its id through `onHighlight`, so the
 * module can make the matching 3D object glow.
 */
export function ActionDock({ actions, onHighlight, defaultOpen = false }: { actions: DockAction[]; onHighlight?: (id: string | null) => void; defaultOpen?: boolean }) {
  const locale = useSettings((s) => s.locale);
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const groups = actions.reduce<Record<string, DockAction[]>>((acc, a) => {
    (acc[a.group ?? ''] ??= []).push(a);
    return acc;
  }, {});
  const hl = (id: string) => ({
    onFocus: () => onHighlight?.(id),
    onBlur: () => onHighlight?.(null),
    onMouseEnter: () => onHighlight?.(id),
    onMouseLeave: () => onHighlight?.(null),
  });
  return (
    <div className="pointer-events-auto flex flex-col items-end gap-2" data-testid="action-dock">
      <button type="button" className="btn btn-ghost" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)} data-testid="dock-toggle">
        <span aria-hidden="true">⌨️</span> {translate('world.controls', locale)}
      </button>
      <div id={panelId} hidden={!open} className="glass-dark max-h-[55svh] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto p-3" data-testid="dock-panel">
        <h2 className="mb-2 font-display text-lg font-bold">{translate('world.controlsTitle', locale)}</h2>
        {Object.entries(groups).map(([g, items]) => (
          <section key={g} aria-label={g || undefined} className="mb-3">
            {g && <h3 className="mb-1 text-sm font-bold uppercase tracking-wider text-lavender">{g}</h3>}
            <ul className="flex flex-col gap-2">
              {items.map((a) => (
                <li key={a.id}>
                  {a.to ? (
                    <Link to={a.to} className="btn btn-ghost w-full justify-start text-left" data-testid={`dock-${a.id}`} {...hl(a.id)}>
                      {a.label}
                    </Link>
                  ) : (
                    <button type="button" className="btn btn-ghost w-full justify-start text-left" onClick={a.onPress} disabled={a.disabled} aria-pressed={a.pressed} data-testid={`dock-${a.id}`} {...hl(a.id)}>
                      {a.label}
                    </button>
                  )}
                  {a.hint && <p className="px-2 text-sm text-lavender">{a.hint}</p>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
