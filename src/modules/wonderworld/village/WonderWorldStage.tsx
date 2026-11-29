import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SceneFallback } from '@/three/SceneCanvas';
import { WorldStage } from '@/three/world/WorldStage';
import type { DockAction } from '@/three/world/ActionDock';
import type { CamOverride } from '@/three/world/useRailCamera';
import { translate } from '@/lib/i18n';
import { useApp } from '@/store/useApp';
import { useSettings } from '@/store/useSettings';
import { EnterFade } from './EnterFade';
import { JourneyHud } from './JourneyHud';
import { VillageScene } from './VillageScene';
import { CALM_FADE_MS, createEnterController, FLIGHT_MS } from './enterController';
import { GATEWAYS, GATEWAY_BY_ID, plaqueText, villageChapters, type Counts } from './gatewayData';
import { enterPose, gatePose } from './villageLayout';

/**
 * The whole WonderWorld journey: the 3D village, the story controls, the dock, the HUD and "wake and enter".
 * Touching a landmark, pressing its "Open" button or pressing Enter on its dock item all call the same `enter`.
 */
export function WonderWorldStage() {
  const nav = useNavigate();
  const locale = useSettings((s) => s.locale);
  const calm = useSettings((s) => s.calmMotion);
  const nickname = useApp((s) => s.profile?.nickname);
  const characters = useApp((s) => s.characters.length);
  const families = useApp((s) => s.families.length);
  const creations = useApp((s) => s.creations.length);
  const memories = useApp((s) => s.memories.length);
  const kindness = useApp((s) => s.progress.kindness.length);
  const places = useApp((s) => s.progress.visitedPlaces.length);
  const counts = useMemo<Counts>(() => ({ characters, families, creations, memories, kindness, places }), [characters, families, creations, memories, kindness, places]);

  const chapters = useMemo(() => villageChapters(locale), [locale]);
  const plaques = useMemo(() => Object.fromEntries(GATEWAYS.map((g) => [g.id, plaqueText(g.id, counts, locale)])), [counts, locale]);

  const [pointerId, setPointerId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [override, setOverride] = useState<CamOverride | null>(null);
  const [entering, setEntering] = useState<string | null>(null);
  const controller = useRef<ReturnType<typeof createEnterController> | null>(null);

  const enter = useCallback(
    (id: string) => {
      const g = GATEWAY_BY_ID[id];
      if (!g || controller.current?.started) return;
      controller.current = createEnterController({
        calm,
        navigate: (path) => nav(path),
        onStart: (_path, isCalm) => {
          setEntering(id);
          if (!isCalm) setOverride(enterPose(g.index));
        },
      });
      controller.current.start(g.path);
    },
    [calm, nav],
  );
  useEffect(() => () => controller.current?.cancel(), []);

  const actions = useMemo<DockAction[]>(
    () => GATEWAYS.map((g) => ({ id: g.id, group: translate('ww.title', locale), label: translate('ww.open', locale).replace('{name}', g.name), onPress: () => enter(g.id) })),
    [enter, locale],
  );

  return (
    <>
      <WorldStage
        testId="hub-scene"
        label={translate('ww.scene', locale)}
        chapters={chapters}
        trackSvh={[680, 560]}
        actions={actions}
        onHighlight={setFocusId}
        fallback={<SceneFallback emojis={['🎃', '👻', '🏮', '🦋', '⭐', '☁️', '🏡', '🌙']} from="#2a1b6e" to="#ff9bd8" text={translate('ww.fallback', locale)} />}
        scene={(ctx) => <VillageScene ctx={ctx} override={override} hoverId={pointerId ?? focusId} onPick={enter} onHover={setPointerId} entering={!!entering} plaques={plaques} />}
        hud={({ index }) => {
          const g = index >= 1 ? GATEWAYS[index - 1] : null;
          return <JourneyHud index={index} gateway={g} nickname={nickname} plaque={g ? plaques[g.id] : ''} entering={!!entering} onOpen={enter} landmarkSide={g ? gatePose(g.index).side : 1} />;
        }}
      />
      {entering && <EnterFade ms={calm ? CALM_FADE_MS : FLIGHT_MS} flight={!calm} />}
    </>
  );
}
