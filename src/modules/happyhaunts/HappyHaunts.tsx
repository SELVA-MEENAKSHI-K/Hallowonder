import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { SceneCanvas, SceneFallback } from '@/three/SceneCanvas';
import type { DockAction } from '@/three/world/ActionDock';
import { festivalAudio, syncFestivalMuteWithSettings } from '@/services/audio/festivalEngine';
import { translate } from '@/lib/i18n';
import { useSettings } from '@/store/useSettings';
import { useFestivalStore } from './festival/store';
import { AREA_ORDER, type AreaId } from './festival/layout';
import { FestivalSceneContent, useResetActionsForArea } from './festival/FestivalScene.module';
import { FestivalHUD } from './festival/HUD/FestivalHUD';

export { CharacterBadge } from './HappyHaunts.glade';

/**
 * HappyHaunts: the 3D Halloween Music Festival. Five areas (Festival, Dance Party, Singing Show,
 * Music Garden, Grand Finale) around a central plaza, joined by a cinematic camera director, with
 * synthesised music and a sung vocal choir. The module's verb is "celebrate": walk between concert
 * areas, lightly join the performance, and watch the Grand Finale.
 *
 * This is a full concept replacement for the earlier Hatching Hollow glade (preserved, inert, at
 * `HappyHaunts.glade.tsx`) per the approved specification. No character creation happens here (D2);
 * `HauntCharacter` data and the `characters` Repository collection are untouched by this module.
 */
export default function HappyHaunts() {
  const nav = useNavigate();
  const locale = useSettings((s) => s.locale);
  const started = useFestivalStore((s) => s.started);
  const area = useFestivalStore((s) => s.area);
  const run = useFestivalStore((s) => s.run);
  const tour = useFestivalStore((s) => s.tour);
  const enter = useFestivalStore((s) => s.enter);
  const go = useFestivalStore((s) => s.go);
  const [actions, setActions] = useState<DockAction[]>([]);
  const [paused, setPaused] = useState(false);

  // Mirrors the app's global sound setting into the festival's own audio engine (section 5 of design.md),
  // so there is one source of truth for "is sound on," and tears the engine down when this route unmounts.
  useEffect(() => {
    const unsub = syncFestivalMuteWithSettings();
    return () => { unsub(); festivalAudio.dispose(); };
  }, []);

  const onEnter = useCallback((withTour: boolean) => enter(withTour), [enter]);
  const onGoArea = useCallback((id: AreaId) => go(id, tour), [go, tour]);
  const onBack = useCallback(() => nav('/world'), [nav]);
  useResetActionsForArea(area, setActions);

  const navActions = useMemo<DockAction[]>(
    () => AREA_ORDER.map((id) => ({ id: `nav-${id}`, group: 'Festival areas', label: translate('hhf.goTo', locale).replace('{area}', translate(`hhf.area.${id}`, locale)), onPress: () => onGoArea(id) })),
    [locale, onGoArea],
  );
  const allActions = useMemo(() => [...navActions, ...actions], [navActions, actions]);

  if (!started) {
    return (
      <div className="relative flex min-h-[70svh] flex-col items-center justify-center gap-5 px-4 py-10 text-center" data-testid="festival-intro">
        <h1 className="font-display text-4xl font-extrabold text-ink sm:text-5xl">{translate('hhf.title', locale)}</h1>
        <p className="max-w-md text-lg">{translate('hhf.tagline', locale)}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button onClick={() => onEnter(false)} data-testid="enter-festival">
            <span aria-hidden="true">🎃</span> {translate('hhf.enter', locale)}
          </Button>
          <Button variant="secondary" onClick={() => onEnter(true)} data-testid="watch-all">
            <span aria-hidden="true">🌙</span> {translate('hhf.watchAll', locale)}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="world-stage relative w-full overflow-hidden" data-testid="festival-stage">
      <SceneCanvas
        className="absolute inset-0"
        label="HappyHaunts: a Halloween music festival with five areas around a glowing castle plaza - a concert stage, a light-up dance floor, a moon-shell singing stage, a music garden, and a grand finale with fireworks."
        pageScroll={false}
        shadows={false}
        post={false}
        paused={paused}
        testId="festival-canvas"
        camera={{ position: [0, 10, 24], fov: 48 }}
        fallback={
          <SceneFallback emojis={['🎃', '🎶', '👻', '🎵', '🏰', '🎆']} from="#0b0826" to="#7c4dff" text="The 3D festival is resting on this device. The lyrics and area names are still available below." />
        }
      >
        <color attach="background" args={['#0b0826']} />
        <fog attach="fog" args={['#1f0f47', 55, 175]} />
        <hemisphereLight args={['#a6a0ff', '#3a1650', 1.15]} />
        <directionalLight position={[16, 30, 18]} intensity={1.4} />
        <FestivalSceneContent area={area} run={run} paused={paused} onActions={setActions} />
      </SceneCanvas>
      <FestivalHUD area={area} onGoArea={onGoArea} onBack={onBack} actions={allActions} />
      <PauseWatcher onPause={setPaused} />
    </div>
  );
}

/** Stops the frame loop when the whole route is hidden (tab switch), mirroring WorldStage's own pause-when-hidden. */
function PauseWatcher({ onPause }: { onPause: (v: boolean) => void }) {
  useEffect(() => {
    const onVis = () => onPause(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [onPause]);
  return null;
}
