import { useMemo, useState } from 'react';
import { PageShell } from '@/components/layout/PageShell';
import { Button, LinkButton } from '@/components/ui/Button';
import { SceneCanvas, SceneFallback } from '@/three/SceneCanvas';
import { FestivalScene, type FestivalTheme } from '@/three/scenes/FestivalScene';
import { useAmbient } from '@/three/useAmbient';
import type { CostumeDesign, PumpkinDesign } from '@/three/previews';
import { FESTIVAL_DECORATIONS, FESTIVAL_MESSAGES, PERFORMANCES, SEASONAL_ACTIVITIES, WISH_STARS, type Performance } from '@/content/festival';
import { INSPIRATION_SETS, SKIN_TONES } from '@/content/studio';
import { CELEBRATION_INFO } from '@/features/destination/FactBadge';
import { useDestinations } from '@/services/content';
import { useApp } from '@/store/useApp';
import { useSettings } from '@/store/useSettings';

const DEFAULT_THEME: FestivalTheme = { sky: '#6b3bbd', accent: '#ff7bb8', light: '#ffd9a8', flags: ['#ff7bb8', '#ffd24a', '#8fe3c0', '#b9a4ff', '#ff8a1f', '#8ecbff'] };
type Tab = 'costumes' | 'pumpkins' | 'perform' | 'world' | 'season' | 'messages';
const TABS: { id: Tab; label: string; emoji: string }[] = [
  { id: 'costumes', label: 'Costume showcase', emoji: '🎭' },
  { id: 'pumpkins', label: 'Pumpkin festival', emoji: '🎃' },
  { id: 'perform', label: 'Performances', emoji: '🎤' },
  { id: 'world', label: 'World celebrations', emoji: '🌍' },
  { id: 'season', label: 'Seasonal fun', emoji: '🎉' },
  { id: 'messages', label: 'Messages', emoji: '💌' },
];

export default function WonderFest() {
  const profile = useApp((s) => s.profile);
  const creations = useApp((s) => s.creations);
  const characters = useApp((s) => s.characters);
  const progress = useApp((s) => s.progress);
  const updateProgress = useApp((s) => s.updateProgress);
  const toast = useApp((s) => s.toast);
  const { destinations } = useDestinations();
  const lightsPref = useSettings((s) => !s.calmMotion);
  const [tab, setTab] = useState<Tab>('costumes');
  const [decor, setDecor] = useState<Set<string>>(new Set(['d-bunting', 'd-lights']));
  const [lanterns, setLanterns] = useState(3);
  const [pumpkinStage, setPumpkinStage] = useState(1);
  const [parade, setParade] = useState(false);
  const [perf, setPerf] = useState<Performance | null>(null);
  const [selCostume, setSelCostume] = useState<number | null>(null);
  const [theme, setTheme] = useState<FestivalTheme>(DEFAULT_THEME);
  const [themeName, setThemeName] = useState<string | null>(null);
  const [wishes, setWishes] = useState<string[]>([]);
  const [msgIdx, setMsgIdx] = useState(0);
  const [lights, setLights] = useState(true);
  useAmbient('festival');

  const costumes = useMemo(() => {
    const mine = creations.filter((c) => c.kind === 'costume').map((c) => ({ name: c.name, design: c.params as unknown as CostumeDesign, mine: true, inspiredBy: c.inspiredBy }));
    if (mine.length >= 3) return mine;
    const samples = INSPIRATION_SETS.slice(0, 5 - mine.length).map((s, i) => ({ name: `Sample: ${s.label}`, design: { ...s.costume, skin: SKIN_TONES[(i + 1) % SKIN_TONES.length] } as CostumeDesign, mine: false, inspiredBy: s.id }));
    return [...mine, ...samples].slice(0, 5);
  }, [creations]);
  const pumpkins = useMemo(() => creations.filter((c) => c.kind === 'pumpkin').map((c) => ({ name: c.name, design: c.params as unknown as PumpkinDesign })), [creations]);
  const friends = useMemo(
    () => (characters.length ? characters.slice(0, 5) : [
      { species: 'ghost' as const, color: '#ffffff', accent: '#7c4dff', name: 'Festival Ghost', costume: 'scarf', accessory: 'party-hat' },
      { species: 'pumpkin' as const, color: '#ff8a1f', accent: '#2fbf8f', name: 'Festival Pumpkin', costume: 'none', accessory: 'crown' },
      { species: 'cat' as const, color: '#ffd9a8', accent: '#ff8a1f', name: 'Festival Cat', costume: 'bowtie', accessory: 'wizard-hat' },
    ]),
    [characters],
  );

  const mark = (id: string) => {
    if (!progress.festivalSeen.includes(id)) void updateProgress((p) => ({ ...p, festivalSeen: [...p.festivalSeen, id] }));
  };
  const toggleDecor = (id: string) => setDecor((d) => { const n = new Set(d); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const sel = selCostume !== null ? costumes[selCostume] : null;

  const applyWorld = (id: string) => {
    const d = destinations.find((x) => x.destinationId === id);
    if (!d) return;
    const p = d.environmentAssetReferences.palette;
    setTheme({ sky: p.sky === '#1b1a5e' ? '#4b35a8' : p.sky, accent: d.tint, light: p.light, flags: [d.tint, p.accent, p.light, '#ffffff', '#ffd24a', '#8fe3c0'] });
    setThemeName(`${d.city}: ${d.festivalName}`);
    toast('success', `The festival square is glowing with ${d.city} colours!`);
    mark(`world-${id}`);
  };

  return (
    <PageShell moduleId="wonderfest" subtitle="A glowing festival of costumes, pumpkins, performances and celebrations from around the world. Everything here is gentle: soft lights, no flashing, no pressure." actions={<Button variant="secondary" onClick={() => setLights((l) => !l)} aria-pressed={lights && lightsPref}>{lights && lightsPref ? '💡 Festival lights on' : '🔅 Festival lights off'}</Button>}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <SceneCanvas
            className="h-[52vh] min-h-[340px] overflow-hidden rounded-[28px]"
            label={`The WonderFest festival square with a stage, lantern strings, a giant pumpkin and a costume showcase. ${lanterns} lanterns are lit.`}
            camera={{ position: [0, 3.2, 11], fov: 48 }}
            testId="festival-scene"
            fallback={<SceneFallback emojis={['🎪', '🎃', '🏮', '🎈', '🎭', '⭐']} from="#4b35a8" to="#ff7bb8" text="3D is resting on this device. Every festival activity still works from the panel!" />}
          >
            <FestivalScene theme={theme} decorations={decor} lanterns={lanterns} pumpkinStage={pumpkinStage} parade={parade} performance={perf} costumes={costumes} pumpkins={pumpkins} friends={friends} wishes={wishes.length} lights={lights && lightsPref} selectedCostume={selCostume} onCostume={setSelCostume} />
          </SceneCanvas>
          {themeName && <p className="mt-2 rounded-2xl bg-white/15 p-2 text-center text-sm font-bold" role="status">Now showing: {themeName}</p>}
          <p className="mt-2 text-center text-sm text-lavender">Drag to look around. Tap a costume on the runway!</p>
        </div>

        <div>
          <div role="tablist" aria-label="Festival sections" className="mb-3 flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-ghost'}`} data-testid={`fest-${t.id}`}>
                <span aria-hidden="true">{t.emoji}</span> {t.label}
              </button>
            ))}
          </div>
          <div className="panel p-5" role="tabpanel" data-testid="fest-panel" aria-live="polite">
            {tab === 'costumes' && (
              <div className="space-y-3">
                <h2 className="text-2xl font-extrabold text-ink">🎭 Costume showcase</h2>
                <p>Your costumes walk the runway. Everyone gets a round of applause!{creations.some((c) => c.kind === 'costume') ? '' : ' These are samples until you design your own.'}</p>
                <ul className="grid gap-2">
                  {costumes.map((c, i) => (
                    <li key={i}>
                      <button onClick={() => { setSelCostume(i); mark(`costume-${i}`); }} aria-pressed={selCostume === i} className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left ${selCostume === i ? 'border-gold bg-[#fff8dc]' : 'border-[#cdbff7] bg-white hover:border-violet'}`} data-testid={`costume-${i}`}>
                        <span className="grid h-12 w-12 place-items-center rounded-full text-2xl" style={{ background: c.design.color }} aria-hidden="true">🎭</span>
                        <span className="font-display font-bold text-ink">{c.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {sel && <p className="rounded-2xl bg-[#eee8ff] p-3 font-semibold text-ink" role="status">👏 “{sel.name}” steps into the spotlight. What a dazzling look!{sel.inspiredBy ? ` Inspired by ${INSPIRATION_SETS.find((s) => s.id === sel.inspiredBy)?.label ?? sel.inspiredBy}.` : ''}</p>}
                <LinkButton to="/studio?tab=costume" variant="secondary">🎨 Design a new costume</LinkButton>
              </div>
            )}

            {tab === 'pumpkins' && (
              <div className="space-y-3">
                <h2 className="text-2xl font-extrabold text-ink">🎃 Interactive pumpkin festival</h2>
                <p>Water the festival pumpkin and watch it grow. Your own pumpkin designs sit in a row in front of it.</p>
                <p className="font-display text-xl font-extrabold text-ink" data-testid="pumpkin-stage">Pumpkin size: {pumpkinStage} of 5 {'🎃'.repeat(pumpkinStage)}</p>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => { if (pumpkinStage < 5) { setPumpkinStage(pumpkinStage + 1); mark('sa-pumpkin'); if (pumpkinStage + 1 === 5) toast('success', 'The festival pumpkin is HUGE! Everyone cheers!'); } else toast('info', 'It cannot grow any bigger. It is just right!'); }} data-testid="grow-pumpkin">💧 Water the pumpkin patch</Button>
                  <Button variant="secondary" onClick={() => setPumpkinStage(1)}>🌱 Start a new pumpkin</Button>
                </div>
                <p className="text-sm">You have designed {pumpkins.length} pumpkin{pumpkins.length === 1 ? '' : 's'}. {pumpkins.length === 0 ? 'Design one in the Studio and it will appear here!' : 'They are on display at the festival.'}</p>
                <LinkButton to="/studio?tab=pumpkin" variant="secondary">🎨 Design a pumpkin</LinkButton>
              </div>
            )}

            {tab === 'perform' && (
              <div className="space-y-3">
                <h2 className="text-2xl font-extrabold text-ink">🎤 Character performances</h2>
                <p>Pick a show and watch it on the festival stage.</p>
                <ul className="grid gap-2">
                  {PERFORMANCES.map((p) => (
                    <li key={p.id}>
                      <button onClick={() => { setPerf(p); mark(p.id); }} aria-pressed={perf?.id === p.id} className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left ${perf?.id === p.id ? 'border-gold bg-[#fff8dc]' : 'border-[#cdbff7] bg-white hover:border-violet'}`} data-testid={`perf-${p.id}`}>
                        <span className="text-3xl" aria-hidden="true">{p.emoji}</span>
                        <span><span className="block font-display font-bold text-ink">{p.title}</span><span className="text-sm">{p.description}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
                {perf ? <div className="rounded-2xl bg-[#eee8ff] p-3 text-ink" role="status"><p className="font-bold">🎶 Now playing: {perf.title}</p><p>{perf.message}</p><Button size="sm" className="mt-2" onClick={() => { setPerf(null); setTimeout(() => setPerf(perf), 50); }}>🔁 Encore!</Button> <Button size="sm" variant="secondary" onClick={() => setPerf(null)}>Take a bow</Button></div> : <p className="text-sm">The stage is waiting for its first performer.</p>}
              </div>
            )}

            {tab === 'world' && (
              <div className="space-y-3">
                <h2 className="text-2xl font-extrabold text-ink">🌍 Celebrations from around the world</h2>
                <p>Not every place celebrates Halloween. Pick a celebration to dress the festival square in its colours, then visit it on the globe for the real story.</p>
                <ul className="grid gap-2" data-testid="world-showcase">
                  {destinations.map((d) => (
                    <li key={d.destinationId} className="rounded-2xl border-2 border-[#cdbff7] bg-white p-3 text-ink">
                      <div className="flex items-center gap-2"><span className="h-4 w-4 rounded-full" style={{ background: d.tint }} aria-hidden="true" /><span className="font-display font-extrabold">{d.city}: {d.festivalName}</span></div>
                      <p className="text-sm font-bold text-violet">{CELEBRATION_INFO[d.celebrationKind].emoji} {CELEBRATION_INFO[d.celebrationKind].label}</p>
                      {d.celebrationKind === 'distinct-festival' && <p className="text-sm">This is its own tradition. Here we only borrow its warm marigold colours, with respect, and the real story is on the globe.</p>}
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" onClick={() => applyWorld(d.destinationId)} data-testid={`world-${d.destinationId}`}>🎨 Dress the festival</Button>
                        <LinkButton size="sm" to={`/dreamland/world/${d.destinationId}`} variant="secondary">Visit the real story</LinkButton>
                      </div>
                    </li>
                  ))}
                  {destinations.length === 0 && <li className="text-sm">The celebrations list is still loading, or could not load. Open the globe and try again.</li>}
                </ul>
                {themeName && <Button size="sm" variant="secondary" onClick={() => { setTheme(DEFAULT_THEME); setThemeName(null); }}>Back to rainbow colours</Button>}
              </div>
            )}

            {tab === 'season' && (
              <div className="space-y-4">
                <h2 className="text-2xl font-extrabold text-ink">🎉 Seasonal activities</h2>
                <ul className="grid gap-3">
                  <li className="rounded-2xl bg-white p-3 text-ink"><p className="font-display font-extrabold">{SEASONAL_ACTIVITIES[0].emoji} {SEASONAL_ACTIVITIES[0].title}</p><p className="text-sm">{SEASONAL_ACTIVITIES[0].description}</p><p className="font-bold">Lanterns lit: {lanterns} of 12</p><div className="mt-1 flex gap-2"><Button size="sm" onClick={() => { setLanterns((n) => Math.min(12, n + 1)); mark('sa-lanterns'); }} data-testid="hang-lantern">🏮 Hang a lantern</Button><Button size="sm" variant="secondary" onClick={() => setLanterns(0)}>Take them down</Button></div></li>
                  <li className="rounded-2xl bg-white p-3 text-ink"><p className="font-display font-extrabold">{SEASONAL_ACTIVITIES[2].emoji} {SEASONAL_ACTIVITIES[2].title}</p><p className="text-sm">{SEASONAL_ACTIVITIES[2].description}</p><Button size="sm" className="mt-1" onClick={() => { setParade((p) => !p); mark('sa-parade'); }} aria-pressed={parade} data-testid="parade">{parade ? '⏹️ Stop the parade' : '🎺 Start the parade'}</Button></li>
                  <li className="rounded-2xl bg-white p-3 text-ink"><p className="font-display font-extrabold">{SEASONAL_ACTIVITIES[3].emoji} {SEASONAL_ACTIVITIES[3].title}</p><p className="text-sm">{SEASONAL_ACTIVITIES[3].description}</p><div className="mt-1 flex flex-wrap gap-2">{WISH_STARS.map((w) => <button key={w} className="chip" onClick={() => { setWishes((x) => [...x, w]); mark('sa-wish'); toast('success', `Your wish floats up: “${w}”`); }}>⭐ {w}</button>)}</div>{wishes.length > 0 && <p className="mt-2 text-sm font-bold">Wishes in the sky: {wishes.length}</p>}</li>
                </ul>
                <div>
                  <h3 className="mb-2 font-display text-lg font-extrabold text-ink">Festival decorations</h3>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Decorations">
                    {FESTIVAL_DECORATIONS.map((d) => <button key={d.id} className="chip" aria-pressed={decor.has(d.id)} onClick={() => toggleDecor(d.id)} data-testid={d.id}><span aria-hidden="true">{d.emoji}</span> {d.label}</button>)}
                  </div>
                </div>
              </div>
            )}

            {tab === 'messages' && (
              <div className="space-y-3">
                <h2 className="text-2xl font-extrabold text-ink">💌 Celebration messages</h2>
                <blockquote className="rounded-2xl bg-[#eee8ff] p-5 text-xl font-bold text-ink" data-testid="fest-message">“{FESTIVAL_MESSAGES[msgIdx]}”</blockquote>
                <p>Happy celebrating, {profile?.nickname}! 🎃</p>
                <Button onClick={() => { setMsgIdx((i) => (i + 1) % FESTIVAL_MESSAGES.length); mark(`msg-${msgIdx}`); }} data-testid="next-message">✨ Another message</Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
