import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { SceneFallback } from '@/three/SceneCanvas';
import { useAmbient } from '@/three/useAmbient';
import { WorldStage } from '@/three/world/WorldStage';
import type { DockAction } from '@/three/world/ActionDock';
import { evenChapters } from '@/three/world/chapters';
import { BLANK_CHARACTER, SPECIES, STARTER_FRIENDS } from '@/content/characters';
import { EGGS } from '@/content/eggs';
import { addMove, removeMove, teach } from './dance/routine';
import { setShapeValue, setPattern, DEFAULT_SHAPE } from './sculpt/shape';
import type { ShapeKey } from './sculpt/shape';
import { toggleAccessory, toggleCostume } from './wardrobe/wardrobe';
import { toSavedCharacter, type CharacterDraft } from './data';
import { goToStation, journeyFor, markHatched, newJourney, stationIndex } from './glade/journey';
import { STATION_IDS, STATION_LABELS, type StationId } from './glade/gladeLayout';
import { GladeScene, type GladeApi } from './glade/GladeScene';
import { StationTray } from './tray/StationTray';
import { FriendCard } from './tray/FriendCard';
import { Workshop2D } from './tray/Workshop2D';
import { validateName, validateText } from '@/lib/validation';
import { newId } from '@/lib/id';
import { useApp } from '@/store/useApp';
import type { CharacterDance, HauntCharacter, MoveId, PatternId, Species, Tempo } from '@/types';

export function CharacterBadge({ c, size = 64 }: { c: Pick<HauntCharacter, 'color' | 'species' | 'accent'>; size?: number }) {
  const sp = SPECIES.find((s) => s.id === c.species);
  return (
    <span className="grid shrink-0 place-items-center rounded-full border-4 shadow-inner" style={{ width: size, height: size, background: c.color, borderColor: c.accent, fontSize: size * 0.55 }} aria-hidden="true">
      {sp?.emoji}
    </span>
  );
}

const CHAPTERS = evenChapters(STATION_IDS.map((id) => ({ id, label: STATION_LABELS[id] })));

/**
 * HappyHaunts: the Hatching Hollow glade. Five stations (Egg Nest, Moonclay Pond, Costume Tree, Dance Floor,
 * Friendship Meadow) joined by a camera that glides between them. The module's verb is "nurture": hatch an egg,
 * mould and paint it, dress it, teach it a dance, name it and welcome it to the meadow.
 */
export default function HappyHaunts() {
  const nav = useNavigate();
  const characters = useApp((s) => s.characters);
  const save = useApp((s) => s.save);
  const remove = useApp((s) => s.remove);
  const toast = useApp((s) => s.toast);
  useAmbient('wonder');

  const [journey, setJourney] = useState(() => newJourney());
  const [started, setStarted] = useState(false);
  const [autoChoice, setAutoChoice] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; catch?: string }>({});
  const [shapeHistory, setShapeHistory] = useState<CharacterDraft['shape'][]>([]);
  const [selectedLantern, setSelectedLantern] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [activeBeat, setActiveBeat] = useState(-1);
  const [pulse, setPulse] = useState(0);
  const [hopKey, setHopKey] = useState(0);
  const [meadowPage, setMeadowPage] = useState(0);
  const [del, setDel] = useState<HauntCharacter | null>(null);
  const [liveText, setLiveText] = useState('');
  const [params, setParams] = useSearchParams();
  const [stationActionList, setStationActionList] = useState<{ id: string; label: string; onPress: () => void }[]>([]);

  useEffect(() => {
    if (params.get('new') === '1') {
      setJourney(newJourney());
      setStarted(true);
      setAutoChoice(null);
      // clear only `new`, so QA params such as ?nogl=1 or ?quality= survive
      const next = new URLSearchParams(params);
      next.delete('new');
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const draft = journey.draft;
  const set = useCallback(<K extends keyof CharacterDraft>(k: K, v: CharacterDraft[K]) => {
    setJourney((j) => ({ ...j, draft: { ...j.draft, [k]: v } }));
  }, []);

  const onHatched = useCallback((d: CharacterDraft) => {
    setJourney((j) => markHatched({ ...j, draft: { ...j.draft, ...d, shape: j.draft.shape ?? { ...DEFAULT_SHAPE } } }));
    toast('success', `${d.name || 'Your new friend'} hatched!`);
  }, [toast]);

  const onDragPart = useCallback((key: ShapeKey, delta: number) => {
    setJourney((j) => {
      const shape = j.draft.shape ?? { ...DEFAULT_SHAPE };
      setShapeHistory((h) => [...h.slice(-9), shape]);
      return { ...j, draft: { ...j.draft, shape: setShapeValue(shape, key, (shape[key] ?? 1) + delta) } };
    });
  }, []);
  const onShapeValue = useCallback((key: ShapeKey, v: number) => {
    setJourney((j) => {
      const shape = j.draft.shape ?? { ...DEFAULT_SHAPE };
      setShapeHistory((h) => [...h.slice(-9), shape]);
      return { ...j, draft: { ...j.draft, shape: setShapeValue(shape, key, v) } };
    });
  }, []);
  const onPattern = useCallback((id: string) => {
    setJourney((j) => ({ ...j, draft: { ...j.draft, shape: setPattern(j.draft.shape ?? { ...DEFAULT_SHAPE }, id as PatternId) } }));
  }, []);
  const onUndoShape = useCallback(() => {
    setShapeHistory((h) => {
      if (h.length === 0) return h;
      const prev = h[h.length - 1];
      setJourney((j) => ({ ...j, draft: { ...j.draft, shape: prev } }));
      return h.slice(0, -1);
    });
  }, []);
  const onResetShape = useCallback(() => {
    setJourney((j) => {
      setShapeHistory((h) => [...h.slice(-9), j.draft.shape ?? { ...DEFAULT_SHAPE }]);
      return { ...j, draft: { ...j.draft, shape: { ...DEFAULT_SHAPE } } };
    });
  }, []);
  const onBackToHatched = onResetShape;

  const onToggleCostume = useCallback((id: string) => {
    set('costume', toggleCostume({ costume: draft.costume, accessory: draft.accessory }, id).costume);
    setPulse((p) => p + 1);
  }, [draft.costume, draft.accessory, set]);
  const onToggleAccessory = useCallback((id: string) => {
    set('accessory', toggleAccessory({ costume: draft.costume, accessory: draft.accessory }, id).accessory);
    setPulse((p) => p + 1);
  }, [draft.costume, draft.accessory, set]);
  const onExpression = useCallback((id: CharacterDraft['expression']) => set('expression', id), [set]);

  const dance: CharacterDance = draft.dance ?? { moves: [], tempo: 'medium' };
  const onTeach = useCallback((id: MoveId) => {
    setJourney((j) => {
      const d = j.draft.dance ?? { moves: [], tempo: 'medium' as Tempo };
      return { ...j, draft: { ...j.draft, dance: { ...d, moves: teach(d.moves, id, selectedLantern) } } };
    });
    setSelectedLantern(null);
  }, [selectedLantern]);
  const onSelectLantern = useCallback((i: number | null) => setSelectedLantern(i), []);
  const onRemoveMove = useCallback((i: number) => {
    setJourney((j) => {
      const d = j.draft.dance ?? { moves: [], tempo: 'medium' as Tempo };
      return { ...j, draft: { ...j.draft, dance: { ...d, moves: removeMove(d.moves, i) } } };
    });
  }, []);
  const onTempo = useCallback((t: Tempo) => {
    setJourney((j) => {
      const d = j.draft.dance ?? { moves: [], tempo: 'medium' as Tempo };
      return { ...j, draft: { ...j.draft, dance: { ...d, tempo: t } } };
    });
  }, []);
  const onShowMe = useCallback(() => {
    if (dance.moves.length === 0) return;
    setPlaying(true);
  }, [dance.moves.length]);
  useEffect(() => {
    if (!playing) return;
    const bs = 60 / ({ slow: 70, medium: 96, fast: 120 }[dance.tempo]);
    const total = (dance.moves.length + 1) * bs * 1000;
    const t = setTimeout(() => setPlaying(false), total + 50);
    return () => clearTimeout(t);
  }, [playing, dance.tempo, dance.moves.length]);

  const meadowFriends = characters;
  const onMeadowPick = useCallback((id: string) => {
    const idx = meadowFriends.findIndex((c) => c.id === id);
    if (idx >= 0) setMeadowPage(Math.floor(idx / 2));
  }, [meadowFriends]);

  const onStation = useCallback((id: StationId) => setJourney((j) => goToStation(j, id)), []);

  const api: GladeApi = useMemo(
    () => ({ onHatched, onDragPart, onPaint: onPattern, onToggleCostume, onToggleAccessory, onExpression, onTeach, onSelectLantern, onRemoveMove, onTempo, onShowMe, onMeadowPick }),
    [onHatched, onDragPart, onPattern, onToggleCostume, onToggleAccessory, onExpression, onTeach, onSelectLantern, onRemoveMove, onTempo, onShowMe, onMeadowPick],
  );

  const startNew = useCallback(() => {
    setJourney(newJourney());
    setStarted(true);
    setAutoChoice(null);
    setErrors({});
  }, []);
  const adoptStarter = useCallback((key: string) => {
    setJourney(newJourney());
    setStarted(true);
    setAutoChoice(key);
  }, []);
  const chooseEggSpecies = useCallback((speciesOrKey: string) => {
    const starter = STARTER_FRIENDS.find((s) => s.key === speciesOrKey);
    const sp = (EGGS.find((e) => e.species === speciesOrKey)?.species ?? 'ghost') as Species;
    const d: CharacterDraft = starter ? { ...starter, shape: { ...DEFAULT_SHAPE } } : { ...BLANK_CHARACTER(), species: sp, shape: { ...DEFAULT_SHAPE } };
    setJourney((j) => markHatched({ ...j, draft: d }));
  }, []);

  const submit = useCallback(async () => {
    const n = validateName(draft.name, 'friend', 24);
    const c = validateText(draft.catchphrase, 'catchphrase', 60, false);
    if (!n.ok || !c.ok) {
      setErrors({ name: n.ok ? undefined : n.message, catch: c.ok ? undefined : c.message });
      return;
    }
    const now = Date.now();
    const id = journey.editingId ?? draft.id ?? newId('ch');
    const item = toSavedCharacter({ ...draft, name: n.value, catchphrase: c.value || 'Hello, friend!' }, id, now);
    if (await save('characters', item)) {
      toast('success', journey.editingId || draft.id ? `${item.name} has been updated!` : `${item.name} joined your friends!`);
      setStarted(false);
      setJourney(newJourney());
      setErrors({});
    }
  }, [draft, journey.editingId, save, toast]);

  const editFriend = useCallback((c: HauntCharacter) => {
    setJourney(journeyFor(c, c.id));
    setStarted(true);
    setErrors({});
  }, []);
  const copyFriend = useCallback(async (c: HauntCharacter) => {
    const now = Date.now();
    const copy: HauntCharacter = { ...c, id: newId('ch'), name: `${c.name} Jr.`.slice(0, 24), createdAt: now, updatedAt: now };
    if (await save('characters', copy)) toast('success', `Made a copy: ${copy.name}`);
  }, [save, toast]);
  const deleteFriend = useCallback((c: HauntCharacter) => setDel(c), []);
  const confirmDelete = useCallback(async () => {
    if (del && (await remove('characters', del.id))) toast('info', `${del.name} waved goodbye.`);
    setDel(null);
  }, [del, remove, toast]);

  const actions: DockAction[] = useMemo(() => {
    const base: DockAction[] = STATION_IDS.map((id) => ({ id: `station-${id}`, group: 'Stations', label: STATION_LABELS[id], onPress: () => onStation(id), disabled: !journey.hatched && id !== 'nest' }));
    return [...base, ...stationActionList.map((a) => ({ ...a, group: STATION_LABELS[journey.station] }))];
  }, [journey.station, journey.hatched, onStation, stationActionList]);

  const registerActions = useCallback((list: { id: string; label: string; onPress: () => void }[]) => {
    setStationActionList((prev) => (prev.length === list.length && prev.every((p, i) => p.id === list[i].id) ? prev : list));
  }, []);

  if (!started) {
    const visible = meadowFriends.slice(0, 2);
    return (
      <HappyHauntsHome
        characters={characters}
        visible={visible}
        onNew={startNew}
        onAdopt={adoptStarter}
        onEdit={editFriend}
        onCopy={copyFriend}
        onDelete={deleteFriend}
        del={del}
        onCancelDelete={() => setDel(null)}
        onConfirmDelete={confirmDelete}
      />
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 px-4 pt-3">
        <Button variant="secondary" size="sm" onClick={() => setStarted(false)}>
          <span aria-hidden="true">←</span> Back
        </Button>
        <h1 className="text-xl font-extrabold text-ink">HappyHaunts</h1>
        <span />
      </div>
      <WorldStage
        testId="glade-stage"
        label="Hatching Hollow: a glade with five stations among glowing mushrooms and crystal arches, where you hatch, mould, dress, teach a dance to, and name a new magical friend."
        chapters={CHAPTERS}
        driver="steps"
        initialIndex={stationIndex(journey.station)}
        actions={actions}
        fallback={
          <div className="w-full">
            <SceneFallback emojis={['🥚', '🎨', '🎄', '💃', '🌼']} from="#241a6b" to="#7c4dff" text="The 3D glade is resting on this device. Use the workshop below instead." />
            <div className="mx-auto mt-4 w-full max-w-xl px-2">
              <Workshop2D
                characters={characters}
                draft={started ? draft : null}
                nameError={errors.name}
                catchError={errors.catch}
                onNew={startNew}
                onAdopt={adoptStarter}
                onChooseEgg={chooseEggSpecies}
                onField={set}
                onShapeValue={onShapeValue}
                onPattern={onPattern}
                onTeach={onTeach}
                onRemoveMove={onRemoveMove}
                onTempo={onTempo}
                onSave={submit}
                onCancel={() => setStarted(false)}
                onEdit={editFriend}
                onCopy={copyFriend}
                onDelete={deleteFriend}
              />
            </div>
          </div>
        }
        scene={(ctx) => {
          // the stations driver's index is the source of truth once mounted; keep the journey station in step with it
          if (STATION_IDS[ctx.index] && STATION_IDS[ctx.index] !== journey.station) {
            queueMicrotask(() => setJourney((j) => ({ ...j, station: STATION_IDS[ctx.index] })));
          }
          return (
            <GladeScene
              ctx={ctx}
              station={journey.station}
              hatched={journey.hatched}
              draft={draft}
              autoChoice={autoChoice}
              meadowVisible={meadowFriends.slice(meadowPage * 2, meadowPage * 2 + 2)}
              selectedLantern={selectedLantern}
              playing={playing}
              activeBeat={activeBeat}
              pulse={pulse}
              hopKey={hopKey}
              api={api}
              onAnnounce={setLiveText}
              registerActions={registerActions}
            />
          );
        }}
        hud={({ goTo, index, webgl }) => {
          if (!webgl) return null; // the fallback (Workshop2D) is the whole experience without WebGL; no HUD to overlay it
          if (index !== stationIndex(journey.station) && journey.hatched) {
            // the chapter controls moved the station: mirror it into the journey (locked stations are disabled already)
            queueMicrotask(() => onStation(STATION_IDS[index]));
          }
          return (
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-end gap-2 p-3 sm:p-4">
              <p className="sr-only" role="status" aria-live="polite">{liveText}</p>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <StationTray
                  station={journey.station}
                  hatched={journey.hatched}
                  draft={draft}
                  onStation={(id) => { onStation(id); goTo(stationIndex(id)); }}
                  nameError={errors.name}
                  catchError={errors.catch}
                  onName={(v) => { set('name', v); setErrors((e) => ({ ...e, name: undefined })); }}
                  onCatchphrase={(v) => { set('catchphrase', v); setErrors((e) => ({ ...e, catch: undefined })); }}
                  onColor={(v) => set('color', v)}
                  onShapeValue={onShapeValue}
                  onResetShape={onResetShape}
                  onUndo={onUndoShape}
                  canUndo={shapeHistory.length > 0}
                  onPattern={onPattern}
                  onPersonality={(v) => set('personality', v)}
                  moves={dance.moves}
                  tempo={dance.tempo}
                  onTempo={onTempo}
                  onTeach={onTeach}
                  onRemoveMove={onRemoveMove}
                  onShowMe={onShowMe}
                  playing={playing}
                  onSave={submit}
                  onBackToHatched={onBackToHatched}
                />
                {journey.station === 'meadow' && (
                  <FriendCard friends={meadowFriends} page={meadowPage} onPage={setMeadowPage} onView={onMeadowPick} onEdit={editFriend} onCopy={copyFriend} onDelete={deleteFriend} />
                )}
              </div>
            </div>
          );
        }}
      />
      <ConfirmDialog open={!!del} title={`Say goodbye to ${del?.name}?`} message="This friend will be removed from your collection. You can always create a new one." onCancel={() => setDel(null)} onConfirm={confirmDelete} />
    </div>
  );
}

/** The landing list before the glade opens: your friends, a button to hatch a new one, and the faraway eggs. */
function HappyHauntsHome({ characters, visible, onNew, onAdopt, onEdit, onCopy, onDelete, del, onCancelDelete, onConfirmDelete }: {
  characters: HauntCharacter[];
  visible: HauntCharacter[];
  onNew: () => void;
  onAdopt: (key: string) => void;
  onEdit: (c: HauntCharacter) => void;
  onCopy: (c: HauntCharacter) => void;
  onDelete: (c: HauntCharacter) => void;
  del: HauntCharacter | null;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}) {
  void visible;
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6">
      <h1 className="mb-1 text-4xl font-extrabold text-ink">🐾 HappyHaunts</h1>
      <p className="mb-5 max-w-2xl text-lg">Nurture friendly ghosts, pumpkin pals and magical creatures in Hatching Hollow. Hatch an egg, mould and paint it, dress it, teach it a dance, and welcome it to the meadow.</p>
      <div className="mb-6 flex flex-wrap gap-3">
        <Button onClick={onNew} data-testid="new-character">🥚 Hatch a new friend</Button>
        <Button variant="secondary" onClick={() => document.getElementById('starter-eggs')?.scrollIntoView({ behavior: 'smooth' })} data-testid="meet-starters">🌍 Meet faraway eggs</Button>
      </div>
      <section aria-labelledby="my-friends">
        <h2 id="my-friends" className="mb-3 text-2xl font-extrabold">Your friends ({characters.length})</h2>
        {characters.length === 0 ? (
          <div className="panel p-6 text-center" data-testid="empty-state">
            <p className="mb-3 text-lg">No friends here yet. Hatch your first egg in Hatching Hollow!</p>
            <Button onClick={onNew}>🥚 Hatch a new friend</Button>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2" data-testid="character-list">
            {characters.map((c) => (
              <li key={c.id} className="panel flex items-center gap-3 p-3" aria-label={`Profile card for ${c.name}`}>
                <CharacterBadge c={c} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-lg font-extrabold text-ink">{c.name}</h3>
                  <p className="text-sm text-violet">{SPECIES.find((s) => s.id === c.species)?.label}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => onEdit(c)}>✏️ Edit</Button>
                  <Button size="sm" variant="secondary" onClick={() => onCopy(c)}>📄 Copy</Button>
                  <Button size="sm" variant="danger" onClick={() => onDelete(c)} aria-label={`Delete ${c.name}`}>🗑️</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section id="starter-eggs" className="mt-8 panel p-5">
        <h2 className="mb-2 text-2xl font-extrabold text-ink">Faraway eggs</h2>
        <p className="mb-3">These are imaginary creatures inspired by the look and feel of different places. They are not meant to represent real people. Pick one and make it your own!</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {STARTER_FRIENDS.map((s) => (
            <li key={s.key} className="rounded-2xl bg-white p-3">
              <div className="flex items-center gap-3">
                <CharacterBadge c={s} size={52} />
                <h3 className="font-display text-lg font-extrabold text-ink">{s.name}</h3>
              </div>
              <p className="mt-2 text-sm">{s.story}</p>
              <Button size="sm" className="mt-2" onClick={() => onAdopt(s.key)} data-testid={`adopt-${s.key}`}>Adopt {s.name.split(' ')[0]}</Button>
            </li>
          ))}
        </ul>
      </section>
      <ConfirmDialog open={!!del} title={`Say goodbye to ${del?.name}?`} message="This friend will be removed from your collection. You can always create a new one." onCancel={onCancelDelete} onConfirm={onConfirmDelete} />
    </div>
  );
}
