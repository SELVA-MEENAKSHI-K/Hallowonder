import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { EGGS } from '@/content/eggs';
import { STARTER_FRIENDS } from '@/content/characters';
import { useHold } from '@/three/interaction/useHold';
import { SignText } from '@/three/world/SignText';
import { EggModel } from '../../hatch/EggModel';
import { ShellBurst } from '../../hatch/ShellBurst';
import { announce, chooseEgg, initialEgg, stageOf, warmHold, warmPress, warmthPercent, type EggState } from '../../hatch/egg';
import type { CharacterDraft } from '../../data';
import { BLANK_CHARACTER } from '@/content/characters';
import { STATION_BY_ID } from '../gladeLayout';

interface Props {
  calm: boolean;
  onHatched: (draft: CharacterDraft) => void;
  /** `?new=1` or the dock asked to open straight at a specific egg or starter key. */
  autoChoice?: string | null;
  /** Called with a short line for the live region every time something changes. */
  onAnnounce: (text: string) => void;
  registerActions: (actions: { id: string; label: string; onPress: () => void }[]) => void;
}

const base = STATION_BY_ID.nest;
const EGG_RADIUS = 1.5;
const STARTER_RADIUS = 4.2;

/** The Egg Nest: choose one of six ordinary eggs or a faraway starter egg, then warm it by holding, by repeated
 * taps, or (for people who cannot hold) by the keyboard twin. Hatching unlocks the rest of the glade. */
export function EggNest({ calm, onHatched, autoChoice, onAnnounce, registerActions }: Props) {
  const [egg, setEgg] = useState<EggState>(initialEgg);
  const [burst, setBurst] = useState(0);
  const lastAnnounced = useRef('');
  const stage = stageOf(egg);

  useEffect(() => {
    if (autoChoice) setEgg((e) => (e.choice ? e : chooseEgg(e, autoChoice)));
  }, [autoChoice]);

  useEffect(() => {
    const line = announce(egg);
    if (line !== lastAnnounced.current) {
      lastAnnounced.current = line;
      onAnnounce(line);
    }
  }, [egg, onAnnounce]);

  useEffect(() => {
    if (stage !== 'hatched') return;
    setBurst((b) => b + 1);
    const starter = STARTER_FRIENDS.find((s) => s.key === egg.choice);
    const draft: CharacterDraft = starter ? { ...starter } : { ...BLANK_CHARACTER(), species: egg.choice as CharacterDraft['species'] };
    const t = setTimeout(() => onHatched(draft), 550);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const hold = useHold({
    onTick: (dt) => setEgg((e) => warmHold(e, dt)),
    onPress: () => setEgg((e) => warmPress(e)),
    enabled: !!egg.choice && stage !== 'hatched',
  });

  useEffect(() => {
    registerActions([
      ...EGGS.map((d) => ({ id: `egg-${d.species}`, label: `Choose an egg: ${d.label}`, onPress: () => setEgg((e) => chooseEgg(e, d.species)) })),
      ...STARTER_FRIENDS.map((s) => ({ id: `faraway-${s.key}`, label: `Choose a faraway egg: ${s.name}`, onPress: () => setEgg((e) => chooseEgg(e, s.key)) })),
      { id: 'warm-egg', label: stage === 'hatched' ? 'Hatched' : 'Warm the egg (hold, or press repeatedly)', onPress: () => setEgg((e) => warmPress(e)) },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const nestPos = useMemo(() => new THREE.Vector3(base.x, 0, base.z), []);
  const eggPositions = useMemo(
    () => EGGS.map((d, i) => {
      const a = (i / EGGS.length) * Math.PI * 2 + base.yaw;
      return { d, x: base.x + Math.cos(a) * EGG_RADIUS, z: base.z + Math.sin(a) * EGG_RADIUS };
    }),
    [],
  );
  const starterPositions = useMemo(
    () => STARTER_FRIENDS.map((s, i) => {
      const a = (i / STARTER_FRIENDS.length) * Math.PI * 2 + base.yaw + 0.3;
      return { s, x: base.x + Math.cos(a) * STARTER_RADIUS, z: base.z + Math.sin(a) * STARTER_RADIUS };
    }),
    [],
  );

  const chosen = EGGS.find((d) => d.species === egg.choice);
  const chosenStarter = STARTER_FRIENDS.find((s) => s.key === egg.choice);
  const design = chosen ?? (chosenStarter ? EGGS.find((d) => d.species === chosenStarter.species) : undefined);

  return (
    <group>
      <SignText position={[nestPos.x, 2.4, nestPos.z]} rotation={[0, base.signYaw, 0]} fontSize={0.22} maxWidth={3}>
        {'Egg Nest\nChoose an egg and warm it'}
      </SignText>
      {!egg.choice &&
        eggPositions.map(({ d, x, z }) => (
          <group key={d.species} position={[x, 0.5, z]} rotation={[0, base.yaw, 0]}>
            <EggModel design={d} stage="choose" warmth={0} calm={calm} onClick={() => setEgg((e) => chooseEgg(e, d.species))} />
          </group>
        ))}
      {!egg.choice &&
        starterPositions.map(({ s, x, z }) => {
          const d = EGGS.find((e) => e.species === s.species)!;
          return (
            <group key={s.key} position={[x, 0.4, z]} rotation={[0, base.yaw, 0]} scale={0.8}>
              <EggModel design={d} stage="choose" warmth={0} calm={calm} onClick={() => setEgg((e) => chooseEgg(e, s.key))} />
            </group>
          );
        })}
      {egg.choice && design && (
        <group position={[nestPos.x, 0.55, nestPos.z]} rotation={[0, base.yaw, 0]} {...hold.bind3d}>
          <EggModel design={design} stage={stage} warmth={egg.warmth} calm={calm} />
        </group>
      )}
      {egg.choice && (
        <SignText position={[nestPos.x, 1.7, nestPos.z]} rotation={[0, base.signYaw, 0]} fontSize={0.16} color="#ffe9a0">
          {stage === 'hatched' ? 'Hatched!' : `Warming… ${warmthPercent(egg)}%`}
        </SignText>
      )}
      <ShellBurst position={[nestPos.x, 0.6, nestPos.z]} color={design?.mark ?? '#ffd24a'} runId={burst} calm={calm} />
    </group>
  );
}
