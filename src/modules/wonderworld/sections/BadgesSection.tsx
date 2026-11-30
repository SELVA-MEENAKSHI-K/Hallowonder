import { BADGES } from '@/content/kindness';
import { useApp } from '@/store/useApp';

/** "Your lantern badges". Moved intact from the old hub page. */
export function BadgesSection() {
  const progress = useApp((s) => s.progress);
  return (
    <section aria-labelledby="bdg" className="glass p-6">
      <h2 id="bdg" className="text-2xl font-extrabold">Your lantern badges</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {BADGES.map((b) => {
          const has = progress.badges.includes(b.id);
          return (
            <li key={b.id} title={b.description} className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold ${has ? 'bg-gold text-ink' : 'bg-white/10 text-lavender'}`}>
              <span aria-hidden="true" className={has ? '' : 'opacity-40 grayscale'}>{b.emoji}</span>
              {b.name}
              <span className="sr-only">{has ? ' earned' : ' not yet earned'}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
