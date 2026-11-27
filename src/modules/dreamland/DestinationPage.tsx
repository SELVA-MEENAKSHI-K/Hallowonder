import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button, LinkButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { EnvironmentCanvas, type EnvCharacter } from '@/three/environments/EnvironmentCanvas';
import { resolveScene } from '@/three/environments/registry';
import type { HotspotItem } from '@/three/environments/Hotspots';
import { CELEBRATION_INFO, KindBadge, Legend, SourceChips, SourceList, StatementList } from '@/features/destination/FactBadge';
import { CostumeActivity, DecorateActivity, LanternActivity, QuizActivity } from '@/features/destination/activities';
import { useDestinations } from '@/services/content';
import { useApp } from '@/store/useApp';
import { useSettings, useMotionOK } from '@/store/useSettings';
import { newId } from '@/lib/id';
import type { ActivityDef, DestinationProgress, DestinationRecord, Discovery } from '@/types';

const STAGES = [
  { id: 'intro', title: 'Welcome', emoji: '🌟' },
  { id: 'context', title: 'Real story', emoji: '📖' },
  { id: 'character', title: 'Meet a friend', emoji: '👋' },
  { id: 'environment', title: 'Look around', emoji: '🔭' },
  { id: 'discover', title: 'Discoveries', emoji: '🔍' },
  { id: 'activity', title: 'Activity', emoji: '🎨' },
  { id: 'conclusion', title: 'Happy ending', emoji: '🎉' },
] as const;

const blank = (): DestinationProgress => ({ stage: 0, discoveries: [], activitiesDone: [], concluded: false, visitedAt: Date.now() });

function Experience({ dest }: { dest: DestinationRecord }) {
  const nav = useNavigate();
  const progress = useApp((s) => s.progress.destinations[dest.destinationId]);
  const updateProgress = useApp((s) => s.updateProgress);
  const save = useApp((s) => s.save);
  const toast = useApp((s) => s.toast);
  const sound = useSettings((s) => s.sound);
  const setSound = useSettings((s) => s.setSound);
  const motionOK = useMotionOK();
  const [stage, setStage] = useState(progress?.stage ?? 0);
  const [lineIdx, setLineIdx] = useState(0);
  const [activeDisc, setActiveDisc] = useState<Discovery | null>(null);
  const [activeAct, setActiveAct] = useState<ActivityDef | null>(null);
  const [city, setCity] = useState(dest.cities.find((c) => c.primary)?.name ?? dest.city);
  const id = dest.destinationId;
  const found = useMemo(() => new Set(progress?.discoveries ?? []), [progress?.discoveries]);
  const done = useMemo(() => new Set(progress?.activitiesDone ?? []), [progress?.activitiesDone]);

  const patch = useCallback(
    (fn: (p: DestinationProgress) => DestinationProgress, visited = false) =>
      updateProgress((pr) => ({
        ...pr,
        visitedPlaces: visited && !pr.visitedPlaces.includes(id) ? [...pr.visitedPlaces, id] : pr.visitedPlaces,
        destinations: { ...pr.destinations, [id]: fn(pr.destinations[id] ?? blank()) },
      })),
    [id, updateProgress],
  );

  useEffect(() => {
    void patch((p) => p, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const go = (i: number) => {
    const n = Math.max(0, Math.min(STAGES.length - 1, i));
    setStage(n);
    void patch((p) => ({ ...p, stage: n }));
    if (n === STAGES.length - 1 && done.size >= 1 && !progress?.concluded) {
      void patch((p) => ({ ...p, concluded: true }));
      toast('success', `Story finished: ${dest.city}! Your lantern badge is glowing.`);
    }
  };

  // Concluded flag also updates when an activity is completed while already at the final stage.
  useEffect(() => {
    if (stage === STAGES.length - 1 && done.size >= 1 && !progress?.concluded) void patch((p) => ({ ...p, concluded: true }));
  }, [stage, done.size, progress?.concluded, patch]);

  const discover = (did: string) => {
    const d = dest.discoveries.find((x) => x.id === did);
    if (!d) return;
    setActiveDisc(d);
    if (!found.has(did)) {
      void patch((p) => ({ ...p, discoveries: [...p.discoveries, did] }));
      toast('success', `You found: ${d.label}!`);
    }
  };

  const items: HotspotItem[] = dest.discoveries.map((d) => ({ id: d.id, label: d.label, emoji: d.emoji, position: d.position, shape: d.shape, color: d.color }));
  const chars: EnvCharacter[] = dest.narrative.characters.map((c, i) => ({ id: c.id, species: c.species, color: c.color, accent: c.accent, position: [0.4 + i * 1.5, 0, 0.9], costume: c.species === 'ghost' ? 'scarf' : 'none', accessory: c.id === 'maple' ? 'wizard-hat' : c.id === 'cempa' ? 'flower-crown' : c.id === 'pomo' ? 'party-hat' : c.id === 'glim' ? 'lantern' : 'none' }));
  const char = dest.narrative.characters[0];
  const Scene = resolveScene(dest.environmentAssetReferences.sceneId);
  const kind = CELEBRATION_INFO[dest.celebrationKind];
  const doneAct = dest.interactiveActivities.filter((a) => done.has(a.id)).length;

  const saveMemory = async (title: string, message: string, kindOf: 'discovery' | 'celebration') => {
    const now = Date.now();
    const ok = await save('memories', { id: newId('mem'), title: title.slice(0, 60), message: message.slice(0, 600), kind: kindOf, mood: kindOf === 'discovery' ? '🔍' : '🎉', color: dest.tint, plant: dest.destinationId === 'mexico' ? 'marigold' : 'sunflower', destinationId: id, growth: 1, wateredOn: [], createdAt: now, updatedAt: now });
    if (ok) toast('success', 'Saved to your Memory Garden!');
  };

  const completeActivity = (a: ActivityDef) => {
    void patch((p) => (p.activitiesDone.includes(a.id) ? p : { ...p, activitiesDone: [...p.activitiesDone, a.id] }));
    toast('success', a.successMessage);
    setActiveAct(null);
  };

  const ActivityBody = (a: ActivityDef) => {
    const common = { activity: a, destinationId: id, sources: dest.verifiedSources, onDone: () => completeActivity(a) };
    switch (a.type) {
      case 'wonder-quiz': return <QuizActivity {...common} />;
      case 'lantern': return <LanternActivity {...common} />;
      case 'costume': return <CostumeActivity {...common} />;
      case 'decorate':
      case 'remember': return <DecorateActivity {...common} />;
      default: return null;
    }
  };

  const panel = (() => {
    switch (STAGES[stage].id) {
      case 'intro':
        return (
          <div className="space-y-4">
            <p className="rounded-2xl bg-[#ffe3f1] px-3 py-1 text-sm font-bold text-[#8a1b52]">🎭 The story below is imaginary. The facts are labelled and sourced.</p>
            <h2 className="text-3xl font-extrabold text-ink">{dest.narrative.title}</h2>
            <p className="text-lg">{dest.narrative.introduction}</p>
            <dl className="grid gap-2 text-ink sm:grid-cols-2">
              <div className="rounded-2xl bg-white p-3"><dt className="text-xs font-bold uppercase text-violet">Celebration</dt><dd className="font-bold">{dest.festivalName}</dd></div>
              <div className="rounded-2xl bg-white p-3"><dt className="text-xs font-bold uppercase text-violet">When</dt><dd>{dest.festivalDateInformation.summary}</dd></div>
              <div className="rounded-2xl bg-white p-3 sm:col-span-2"><dt className="text-xs font-bold uppercase text-violet">What kind of celebration is it?</dt><dd><span className="font-bold">{kind.emoji} {kind.label}.</span> {dest.celebrationKindNote}</dd></div>
            </dl>
            <fieldset className="rounded-2xl bg-white p-3 text-ink">
              <legend className="px-1 text-xs font-bold uppercase text-violet">Places on the map</legend>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cities">
                {dest.cities.map((c) => (
                  <button key={c.name} role="radio" aria-checked={city === c.name} className="chip" onClick={() => setCity(c.name)}>📍 {c.name}</button>
                ))}
              </div>
              {dest.cities.filter((c) => c.name === city).map((c) => (
                <p key={c.name} className="mt-2 text-sm" data-testid="city-note">{c.note}{c.primary ? ' (Our story happens here.)' : ''}<SourceChips ids={c.sourceIds} sources={dest.verifiedSources} /> <span className="text-xs text-violet">({c.latitude.toFixed(2)}°, {c.longitude.toFixed(2)}°)</span></p>
              ))}
            </fieldset>
          </div>
        );
      case 'context':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-ink">📖 The real story</h2>
            <p>{dest.narrative.contextIntro}</p>
            <h3 className="font-display text-xl font-extrabold text-ink">Culture and traditions</h3>
            <StatementList items={dest.culturalDescription} sources={dest.verifiedSources} />
            <h3 className="font-display text-xl font-extrabold text-ink">History</h3>
            <StatementList items={dest.historicalContext} sources={dest.verifiedSources} />
            <p className="text-sm">Want to know more? <a className="font-bold text-violet underline" href="#sources">See the sources and explore further</a>.</p>
          </div>
        );
      case 'character':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-ink">👋 Meet {char.name}</h2>
            <p>{dest.narrative.characterIntro}</p>
            <div className="rounded-2xl bg-white p-4 text-ink">
              <div className="mb-2 flex flex-wrap items-center gap-2"><span className="font-display text-xl font-extrabold">{char.name}</span><KindBadge kind="fictional-character" /></div>
              <p className="mb-3 text-sm">{char.intro}</p>
              <motion.blockquote key={lineIdx} initial={motionOK ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-[#eee8ff] p-4 text-lg font-semibold" data-testid="character-line">“{char.lines[lineIdx]}”</motion.blockquote>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => setLineIdx((i) => Math.max(0, i - 1))} disabled={lineIdx === 0}>← Before</Button>
                <Button size="sm" onClick={() => setLineIdx((i) => Math.min(char.lines.length - 1, i + 1))} disabled={lineIdx === char.lines.length - 1} data-testid="next-line">Next →</Button>
                <span className="text-sm">{lineIdx + 1} / {char.lines.length}</span>
              </div>
            </div>
            <p className="text-sm">Tip: click {char.name} in the 3D picture for a little hop!</p>
          </div>
        );
      case 'environment':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-ink">🔭 Look around {dest.city}</h2>
            <p>{dest.narrative.environmentIntro}</p>
            <ul className="list-disc space-y-1 pl-6">
              <li>Drag the picture to look left and right.</li>
              <li>Scroll or pinch to move closer.</li>
              <li>Glowing sparkles are discoveries. Tap them!</li>
            </ul>
            <Button variant="secondary" onClick={() => setSound(!sound)} aria-pressed={sound}>{sound ? '🔊 Sound on' : '🔈 Turn on gentle sounds'}</Button>
          </div>
        );
      case 'discover':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-ink">🔍 Discoveries ({found.size} of {dest.discoveries.length})</h2>
            <p>{dest.narrative.discoveryIntro}</p>
            <ul className="grid gap-2 sm:grid-cols-2" data-testid="discovery-list">
              {dest.discoveries.map((d) => (
                <li key={d.id}>
                  <button onClick={() => discover(d.id)} className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left text-ink transition-colors ${found.has(d.id) ? 'border-mint bg-[#e6fff4]' : 'border-[#cdbff7] bg-white hover:border-violet'}`} data-testid={`disc-${d.id}`}>
                    <span className="text-3xl" aria-hidden="true">{found.has(d.id) ? '✅' : d.emoji}</span>
                    <span><span className="block font-display font-bold">{d.label}</span><span className="text-xs">{found.has(d.id) ? 'Found! Tap to read again.' : 'Tap to discover'}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      case 'activity':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-ink">🎨 Make something</h2>
            <p>{dest.narrative.activityIntro}</p>
            {!activeAct ? (
              <ul className="grid gap-3">
                {dest.interactiveActivities.map((a) => (
                  <li key={a.id}>
                    <button onClick={() => setActiveAct(a)} className={`w-full rounded-2xl border-2 p-4 text-left text-ink transition-colors ${done.has(a.id) ? 'border-mint bg-[#e6fff4]' : 'border-[#cdbff7] bg-white hover:border-violet'}`} data-testid={`act-${a.id}`}>
                      <span className="font-display text-lg font-extrabold">{done.has(a.id) ? '✅ ' : ''}{a.title}</span>
                      <span className="block text-sm">{a.instructions}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="space-y-3">
                <Button variant="secondary" size="sm" onClick={() => setActiveAct(null)}>← All activities</Button>
                <h3 className="text-xl font-extrabold text-ink">{activeAct.title}</h3>
                <p>{activeAct.instructions}</p>
                {ActivityBody(activeAct)}
              </div>
            )}
          </div>
        );
      default:
        return (
          <div className="space-y-4" data-testid="conclusion">
            <h2 className="text-3xl font-extrabold text-ink">🎉 Happy ending</h2>
            <p className="text-lg">{dest.narrative.conclusion}</p>
            <ul className="grid grid-cols-3 gap-2 text-center text-ink">
              <li className="rounded-2xl bg-white p-3"><div className="text-3xl font-extrabold">{found.size}/{dest.discoveries.length}</div><div className="text-xs font-bold">discoveries</div></li>
              <li className="rounded-2xl bg-white p-3"><div className="text-3xl font-extrabold">{doneAct}/{dest.interactiveActivities.length}</div><div className="text-xs font-bold">activities</div></li>
              <li className="rounded-2xl bg-white p-3"><div className="text-3xl">{progress?.concluded ? '🏮' : '🕯️'}</div><div className="text-xs font-bold">{progress?.concluded ? 'badge lit' : 'almost lit'}</div></li>
            </ul>
            {doneAct === 0 && <p className="rounded-2xl bg-[#fff0c8] p-3 font-semibold text-[#7a4a00]">Try one activity to light this story’s lantern. <button className="underline" onClick={() => go(5)}>Go to the activities</button></p>}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => saveMemory(`My visit to ${dest.city}`, `I explored ${dest.festivalName} in ${dest.city}, ${dest.country}. ${dest.narrative.conclusion}`, 'celebration')} data-testid="save-trip-memory">🌻 Save this trip to Memory Garden</Button>
              <LinkButton to={`/studio?tab=costume&set=${dest.destinationId}`} variant="secondary">🎨 Make something inspired by here</LinkButton>
              <LinkButton to="/wonderfest" variant="secondary">🎪 Visit WonderFest</LinkButton>
              <Button variant="secondary" onClick={() => nav(`/dreamland?tab=globe&dest=${id}`)} data-testid="back-to-globe-end">🌍 Back to the globe</Button>
            </div>
          </div>
        );
    }
  })();

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-28 pt-4 md:pb-16">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" size="sm" onClick={() => nav(`/dreamland?tab=globe&dest=${id}`)} data-testid="back-to-globe">🌍 Back to the globe</Button>
        <div className="text-right">
          <h1 className="text-3xl font-extrabold md:text-4xl">{dest.city}, {dest.country}</h1>
          <p className="font-semibold text-lavender">{dest.festivalName}</p>
        </div>
      </div>

      <ol className="mb-4 flex gap-1 overflow-x-auto scroll-hide" aria-label="Story steps">
        {STAGES.map((s, i) => (
          <li key={s.id} className="flex-1">
            <button onClick={() => go(i)} aria-current={stage === i ? 'step' : undefined} className={`flex min-h-12 w-full min-w-[84px] flex-col items-center justify-center rounded-2xl px-2 py-1 text-xs font-bold transition-colors ${stage === i ? 'bg-gold text-ink' : i < stage ? 'bg-white/25' : 'bg-white/10 hover:bg-white/20'}`} data-testid={`stage-${s.id}`}>
              <span aria-hidden="true" className="text-lg">{s.emoji}</span>{i + 1}. {s.title}
            </button>
          </li>
        ))}
      </ol>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <EnvironmentCanvas
            testId="destination-scene"
            label={`${dest.city} 3D scene: ${dest.environmentAssetReferences.props.join(', ').replace(/-/g, ' ')}`}
            palette={dest.environmentAssetReferences.palette}
            ambient={dest.environmentAssetReferences.ambient}
            scene={<Scene />}
            characters={chars}
            items={items}
            found={found}
            activeId={activeDisc?.id}
            onSelect={(d) => { if (stage < 3) go(4); discover(d); }}
            onCharacter={() => { go(2); setLineIdx((i) => (i + 1) % char.lines.length); }}
            highlightCharacter={STAGES[stage].id === 'character'}
            fallbackEmojis={['🎃', '🏮', '🍂', '✨', '👻', '🏡']}
          />
          {activeDisc && (
            <motion.div initial={motionOK ? { opacity: 0, y: 12 } : false} animate={{ opacity: 1, y: 0 }} className="panel p-4" role="region" aria-label={`Discovery: ${activeDisc.label}`} data-testid="discovery-card">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-extrabold text-ink"><span aria-hidden="true">{activeDisc.emoji} </span>{activeDisc.label}</h3>
                <Button size="sm" variant="secondary" onClick={() => setActiveDisc(null)} aria-label="Close discovery">✕</Button>
              </div>
              {activeDisc.fact ? (
                <>
                  <p className="mt-1">{activeDisc.fact.text}<SourceChips ids={activeDisc.fact.sourceIds} sources={dest.verifiedSources} /></p>
                  <div className="mt-2"><KindBadge kind={activeDisc.fact.kind} /></div>
                </>
              ) : (
                <>
                  <p className="mt-1">{activeDisc.imaginary}</p>
                  <div className="mt-2"><KindBadge kind="imaginary-scenario" /></div>
                </>
              )}
              <Button size="sm" variant="secondary" className="mt-3" onClick={() => saveMemory(`Discovered: ${activeDisc.label}`, activeDisc.fact?.text ?? activeDisc.imaginary ?? '', 'discovery')}>🌻 Save to Memory Garden</Button>
            </motion.div>
          )}
        </div>

        <div>
          <div className="panel p-5" data-testid="story-panel" aria-live="polite">{panel}</div>
          <div className="mt-3 flex justify-between gap-3">
            <Button variant="secondary" onClick={() => go(stage - 1)} disabled={stage === 0}>← Back</Button>
            <Button onClick={() => go(stage + 1)} disabled={stage === STAGES.length - 1} data-testid="next-stage">Next: {STAGES[Math.min(stage + 1, STAGES.length - 1)].title} →</Button>
          </div>
        </div>
      </div>

      <section className="glass mt-8 space-y-4 p-5" id="sources" aria-labelledby="src-title">
        <h2 id="src-title" className="text-2xl font-extrabold">📚 Sources and further reading</h2>
        <p>Facts in this story come from these references. Fictional characters and imaginary scenarios are labelled and are not from these sources.</p>
        <Legend />
        <SourceList sources={dest.verifiedSources} />
        <p className="text-sm text-lavender">Links open other websites. Please ask a grown-up before exploring further.</p>
      </section>
    </div>
  );
}

export default function DestinationPage() {
  const { destinationId } = useParams();
  const { status, destinations, reload, error } = useDestinations();
  const dest = destinations.find((d) => d.destinationId === destinationId);
  if (status === 'loading') return <Loader label="Packing our bags…" />;
  if (status === 'error')
    return (
      <div className="px-4 py-12">
        <EmptyState emoji="🧳" title="We couldn’t open this place" text={`The travel stories didn’t load${error ? ` (${error})` : ''}. Check your connection and try again.`} action={<div className="flex gap-3"><Button onClick={reload}>Try again</Button><Link className="btn btn-secondary" to="/dreamland">Back to Dreamland</Link></div>} />
      </div>
    );
  if (!dest)
    return (
      <div className="px-4 py-12">
        <EmptyState emoji="🧭" title="That place isn’t on our map" text="This destination does not exist (yet). Let’s head back to the globe and pick another one." action={<LinkButton to="/dreamland">Back to the globe</LinkButton>} />
      </div>
    );
  return <Experience key={dest.destinationId} dest={dest} />;
}
