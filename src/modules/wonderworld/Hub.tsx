import { Link, useNavigate } from 'react-router-dom';
import { SceneCanvas, SceneFallback } from '@/three/SceneCanvas';
import { HubScene } from '@/three/scenes/HubScene';
import { useAmbient } from '@/three/useAmbient';
import { Reveal } from '@/components/ui/Reveal';
import { LinkButton } from '@/components/ui/Button';
import { MODULES } from '@/content/modules';
import { BADGES, dailySuggestion } from '@/content/kindness';
import { useApp } from '@/store/useApp';
import { todayISO } from '@/lib/id';
import { useMotionOK } from '@/store/useSettings';

export default function Hub() {
  const nav = useNavigate();
  const profile = useApp((s) => s.profile);
  const progress = useApp((s) => s.progress);
  const characters = useApp((s) => s.characters);
  const families = useApp((s) => s.families);
  const creations = useApp((s) => s.creations);
  const memories = useApp((s) => s.memories);
  const motionOK = useMotionOK();
  useAmbient('wonder');
  const daily = dailySuggestion(todayISO());
  const concluded = Object.values(progress.destinations).filter((d) => d.concluded).length;

  const stats = [
    { label: 'Friends made', value: characters.length, emoji: '👻' },
    { label: 'Families', value: families.length, emoji: '🏡' },
    { label: 'Creations', value: creations.length, emoji: '🎨' },
    { label: 'Memories', value: memories.length, emoji: '🌻' },
    { label: 'Kind lanterns', value: progress.kindness.length, emoji: '🏮' },
    { label: 'Places visited', value: progress.visitedPlaces.length, emoji: '🧭' },
  ];

  return (
    <div>
      <section className="relative h-[68vh] min-h-[460px] w-full overflow-hidden" aria-labelledby="hub-title">
        <SceneCanvas
          className="absolute inset-0"
          label="WonderWorld village with seven glowing doorways, one for each module"
          pageScroll
          testId="hub-scene"
          fallback={<SceneFallback emojis={['🎃', '👻', '🏮', '🦋', '⭐', '☁️', '🏡', '🌙']} from="#2a1b6e" to="#ff9bd8" text="Your device is resting its 3D magic. Use the doorway cards below to explore!" />}
        >
          <HubScene onSelect={(p) => nav(p)} />
        </SceneCanvas>
        <div className="pointer-events-none absolute inset-x-0 top-4 z-10 px-4 text-center">
          <h1 id="hub-title" className="text-shadow-glow text-4xl font-extrabold md:text-6xl">WonderWorld</h1>
          <p className="mt-1 text-lg font-semibold">Hello, {profile?.nickname}! Which doorway will you open?</p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-4 pb-28 pt-8 md:pb-16">
        <section aria-label="Your adventure so far">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {stats.map((s) => (
              <li key={s.label} className="glass p-3 text-center">
                <div className="text-3xl" aria-hidden="true">{s.emoji}</div>
                <div className="font-display text-3xl font-extrabold">{s.value}</div>
                <div className="text-sm font-semibold text-lavender">{s.label}</div>
              </li>
            ))}
          </ul>
        </section>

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

        <section aria-labelledby="mods">
          <h2 id="mods" className="mb-4 text-3xl font-extrabold">All the doorways</h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m, i) => (
              <li key={m.id}>
                <Reveal delay={motionOK ? i * 0.04 : 0}>
                  <Link to={m.path} className="group flex h-full gap-4 rounded-[28px] p-5 transition-transform hover:-translate-y-1" style={{ background: `linear-gradient(135deg, ${m.from}, ${m.to})`, color: m.ink }}>
                    <span className="text-5xl transition-transform group-hover:rotate-6 group-hover:scale-110" aria-hidden="true">{m.emoji}</span>
                    <span>
                      <span className="block font-display text-sm font-bold opacity-80">Module {m.number}</span>
                      <span className="block font-display text-2xl font-extrabold">{m.name}</span>
                      <span className="mt-1 block text-base font-medium">{m.blurb}</span>
                    </span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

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
      </div>
    </div>
  );
}
