import { Reveal } from '@/components/ui/Reveal';
import { LinkButton } from '@/components/ui/Button';
import { dailySuggestion } from '@/content/kindness';
import { useApp } from '@/store/useApp';
import { todayISO } from '@/lib/id';

/** The WonderMap feature card and "Kindness for today". Moved intact from the old hub page. */
export function FeaturedSection() {
  const progress = useApp((s) => s.progress);
  const daily = dailySuggestion(todayISO());
  const concluded = Object.values(progress.destinations).filter((d) => d.concluded).length;
  return (
    <section className="grid gap-5 lg:grid-cols-[2fr_1fr]" aria-label="Featured">
      <Reveal>
        <div className="relative overflow-hidden rounded-[28px] p-6 md:p-8" style={{ background: 'linear-gradient(135deg,#8ecbff,#b9a4ff)', color: '#1b2f6b' }}>
          <div className="absolute -right-4 -top-6 text-[8rem] opacity-25" aria-hidden="true">🌍</div>
          <h2 className="text-3xl font-extrabold">WonderMap: One World, Many Celebrations</h2>
          <p className="mt-2 max-w-xl text-lg font-medium" style={{ color: '#1b2f6b' }}>Spin the globe to visit London, Dublin, Salem, Mexico and Tokyo. Meet friendly characters, read real stories and make something lovely.</p>
          <p className="mt-2 font-semibold">Stories finished: {concluded} of 5</p>
          <LinkButton to="/dreamland" className="mt-4" data-testid="hub-wondermap">🌍 Open the globe</LinkButton>
        </div>
      </Reveal>
      <Reveal delay={0.1}>
        <div className="panel h-full p-6">
          <p className="font-display text-sm font-bold uppercase tracking-widest text-violet">Kindness for today</p>
          <h2 className="mt-1 text-2xl font-extrabold text-ink"><span aria-hidden="true">{daily.emoji} </span>{daily.title}</h2>
          <p className="mt-2">{daily.description}</p>
          <LinkButton to="/kindness" variant="secondary" className="mt-4">Light a lantern</LinkButton>
        </div>
      </Reveal>
    </section>
  );
}
