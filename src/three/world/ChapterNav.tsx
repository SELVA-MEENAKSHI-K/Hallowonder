import type { Chapter } from './chapters';
import { translate } from '@/lib/i18n';
import { useSettings } from '@/store/useSettings';

/**
 * Previous and next buttons plus one button per chapter: the keyboard and touch twin of scrolling.
 * Every control is at least 48 px tall; chapter buttons are 32 px wide with an 8 px gap (WCAG 2.2 target size).
 * A polite live region announces each new chapter to screen readers.
 */
export function ChapterNav({ chapters, index, onGo }: { chapters: Chapter[]; index: number; onGo: (i: number) => void }) {
  const locale = useSettings((s) => s.locale);
  const last = chapters.length - 1;
  const prevLabel = chapters[Math.max(0, index - 1)]?.label ?? '';
  const nextLabel = chapters[Math.min(last, index + 1)]?.label ?? '';
  // With many chapters the dots cannot fit a phone: show the chapter name between the arrows there, and the dots from md up.
  const many = chapters.length > 5;
  return (
    <nav aria-label={translate('world.chapters', locale)} className="pointer-events-auto glass-dark flex max-w-full items-center gap-2 px-2" data-testid="chapter-nav">
      <button type="button" className="btn btn-ghost btn-icon" onClick={() => onGo(index - 1)} disabled={index <= 0} aria-label={`${translate('world.prev', locale)}: ${prevLabel}`} data-testid="chapter-prev">
        <span aria-hidden="true">◀</span>
      </button>
      <ol className={many ? 'hidden items-center gap-2 md:flex' : 'flex items-center gap-2'}>
        {chapters.map((c, i) => (
          <li key={c.id}>
            <button type="button" onClick={() => onGo(i)} aria-label={c.label} aria-current={i === index ? 'step' : undefined} className="grid h-12 w-8 place-items-center" data-testid={`chapter-dot-${c.id}`}>
              <span aria-hidden="true" className={`block rounded-full transition-all ${i === index ? 'h-3 w-6 bg-gold' : 'h-3 w-3 bg-white/55'}`} />
            </button>
          </li>
        ))}
      </ol>
      <span className={`min-w-[7rem] px-1 text-center font-display text-base font-bold ${many ? 'block md:hidden' : 'hidden sm:block'}`} aria-hidden="true" data-testid="chapter-label">
        {chapters[index]?.label}
      </span>
      <button type="button" className="btn btn-ghost btn-icon" onClick={() => onGo(index + 1)} disabled={index >= last} aria-label={`${translate('world.next', locale)}: ${nextLabel}`} data-testid="chapter-next">
        <span aria-hidden="true">▶</span>
      </button>
      <p className="sr-only" role="status" aria-live="polite" data-testid="chapter-live">
        {chapters[index]?.label}
      </p>
    </nav>
  );
}
