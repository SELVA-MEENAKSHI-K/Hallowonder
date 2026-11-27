import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button, LinkButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { EnvironmentCanvas } from '@/three/environments/EnvironmentCanvas';
import { FantasyScene } from '@/three/environments/FantasyScene';
import type { HotspotItem } from '@/three/environments/Hotspots';
import { FANTASY_BY_ID, FANTASY_LOCATIONS } from '@/content/fantasy';
import { useApp } from '@/store/useApp';
import { useMotionOK } from '@/store/useSettings';
import { newId } from '@/lib/id';
import { KindBadge } from '@/features/destination/FactBadge';

export default function FantasyPlace() {
  const { placeId = '' } = useParams();
  const loc = FANTASY_BY_ID[placeId];
  const nav = useNavigate();
  const progress = useApp((s) => s.progress);
  const updateProgress = useApp((s) => s.updateProgress);
  const save = useApp((s) => s.save);
  const toast = useApp((s) => s.toast);
  const motionOK = useMotionOK();
  const [line, setLine] = useState(0);
  const [active, setActive] = useState<string | null>(null);

  const found = useMemo(() => new Set(progress.fantasyDiscoveries.filter((f) => f.startsWith(`${placeId}:`)).map((f) => f.split(':')[1])), [progress.fantasyDiscoveries, placeId]);
  if (!loc)
    return <div className="px-4 py-12"><EmptyState emoji="🧭" title="That land isn’t on the map" text="Let’s go back to Dreamland and pick another one." action={<LinkButton to="/dreamland?tab=islands">Back to Dreamland</LinkButton>} /></div>;

  const items: HotspotItem[] = loc.objects.map((o) => ({ id: o.id, label: o.label, emoji: o.emoji, position: o.position, shape: o.shape, color: o.color }));
  const activeObj = loc.objects.find((o) => o.id === active) ?? null;
  const idx = FANTASY_LOCATIONS.findIndex((l) => l.id === loc.id);
  const next = FANTASY_LOCATIONS[(idx + 1) % FANTASY_LOCATIONS.length];

  const discover = (id: string) => {
    setActive(id);
    if (!found.has(id)) {
      void updateProgress((p) => ({ ...p, fantasyDiscoveries: [...p.fantasyDiscoveries, `${loc.id}:${id}`] }));
      toast('success', `You found: ${loc.objects.find((o) => o.id === id)?.label}!`);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-28 pt-4 md:pb-16">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" size="sm" onClick={() => nav('/dreamland?tab=islands')} data-testid="back-to-dreamland">🏝️ Back to Dreamland</Button>
        <div className="text-right"><h1 className="text-3xl font-extrabold md:text-4xl"><span aria-hidden="true">{loc.emoji} </span>{loc.name}</h1><p className="font-semibold text-lavender">{loc.tagline}</p></div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <EnvironmentCanvas
            testId="fantasy-scene"
            label={`${loc.name}, a magical dreamland. ${loc.description}`}
            palette={loc.palette}
            ambient={loc.id === 'moonlight-garden' ? 'garden' : 'wonder'}
            scene={<FantasyScene loc={loc} />}
            characters={[{ id: 'host', species: loc.character.species, color: loc.character.color, accent: loc.character.accent, position: [0.2, 0, 0.9] }]}
            items={items}
            found={found}
            activeId={active}
            onSelect={discover}
            onCharacter={() => setLine((l) => (l + 1) % loc.character.lines.length)}
            fallbackEmojis={[loc.emoji, '✨', '🏮', '🦋']}
          />
          {activeObj && (
            <motion.div initial={motionOK ? { opacity: 0, y: 12 } : false} animate={{ opacity: 1, y: 0 }} className="panel p-4" data-testid="fantasy-discovery">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-extrabold text-ink"><span aria-hidden="true">{activeObj.emoji} </span>{activeObj.label}</h3>
                <Button size="sm" variant="secondary" onClick={() => setActive(null)} aria-label="Close">✕</Button>
              </div>
              <p className="mt-1">{activeObj.message}</p>
              <div className="mt-2"><KindBadge kind="imaginary-scenario" /></div>
              <Button size="sm" variant="secondary" className="mt-3" onClick={async () => {
                const now = Date.now();
                if (await save('memories', { id: newId('mem'), title: `Found in ${loc.name}: ${activeObj.label}`, message: activeObj.message, kind: 'discovery', mood: '🔍', color: loc.palette.accent, plant: 'moonflower', growth: 1, wateredOn: [], createdAt: now, updatedAt: now })) toast('success', 'Saved to your Memory Garden!');
              }}>🌻 Save to Memory Garden</Button>
            </motion.div>
          )}
        </div>
        <div className="space-y-4">
          <section className="panel space-y-3 p-5" aria-labelledby="place-about">
            <h2 id="place-about" className="text-2xl font-extrabold text-ink">About {loc.name}</h2>
            <p>{loc.description}</p>
            <p className="rounded-2xl bg-[#ffe3f1] px-3 py-1 text-sm font-bold text-[#8a1b52]">✨ Dreamland is imaginary. Everything here is made up for fun.</p>
          </section>
          <section className="panel space-y-3 p-5" aria-labelledby="place-friend">
            <h2 id="place-friend" className="text-2xl font-extrabold text-ink">👋 {loc.character.name} says…</h2>
            <blockquote className="rounded-2xl bg-[#eee8ff] p-4 text-lg font-semibold" data-testid="fantasy-line">“{loc.character.lines[line]}”</blockquote>
            <Button size="sm" onClick={() => setLine((l) => (l + 1) % loc.character.lines.length)}>Tell me more →</Button>
          </section>
          <section className="panel p-5" aria-labelledby="place-find">
            <h2 id="place-find" className="mb-3 text-2xl font-extrabold text-ink">🔍 Discoveries ({found.size} of {loc.objects.length})</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {loc.objects.map((o) => (
                <li key={o.id}>
                  <button onClick={() => discover(o.id)} className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left text-ink ${found.has(o.id) ? 'border-mint bg-[#e6fff4]' : 'border-[#cdbff7] bg-white hover:border-violet'}`} data-testid={`fobj-${o.id}`}>
                    <span className="text-3xl" aria-hidden="true">{found.has(o.id) ? '✅' : o.emoji}</span>
                    <span className="font-display font-bold">{o.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            {found.size === loc.objects.length && <p className="mt-3 rounded-2xl bg-[#e6fff4] p-3 font-bold text-[#0f5a38]" role="status">🎉 You found every treasure in {loc.name}! {loc.character.name} is delighted.</p>}
          </section>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => nav(`/dreamland/place/${next.id}`)}>Next land: {next.name} →</Button>
            <LinkButton to="/kindness" variant="secondary">💛 Kindness Carnival</LinkButton>
          </div>
        </div>
      </div>
    </div>
  );
}
