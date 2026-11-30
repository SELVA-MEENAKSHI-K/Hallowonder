import { useEffect, useId, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { SceneCanvas, useQuality, type CamConfig } from '../SceneCanvas';
import { useSettings } from '@/store/useSettings';
import { translate } from '@/lib/i18n';
import { ActionDock, type DockAction } from './ActionDock';
import { ChapterNav } from './ChapterNav';
import { PerfProbe } from './PerfProbe';
import { ProgressSmoother } from './ProgressSmoother';
import { WorldEffects } from './WorldEffects';
import { useScrollDirector } from './useScrollDirector';
import { useStepDirector } from './useStepDirector';
import type { Chapter } from './chapters';

/** What scene code receives. Pass it down as props: React context does not cross the R3F canvas boundary. */
export interface SceneCtx {
  /** Raw scroll progress 0..1 (a ref: read it inside the render loop). */
  progress: MutableRefObject<number>;
  /** Damped progress. The camera and the atmosphere use this one. */
  smooth: MutableRefObject<number>;
  /** The nearest chapter. Changes only when the scroll crosses a midpoint between two chapters. */
  index: number;
  /** Scroll to a chapter. The same call the chapter controls make. */
  goTo: (i: number) => void;
  calm: boolean;
  quality: ReturnType<typeof useQuality>;
  chapters: Chapter[];
}

export interface HudCtx {
  index: number;
  goTo: (i: number) => void;
  chapters: Chapter[];
  calm: boolean;
  webgl: boolean;
}

interface Props {
  testId: string;
  /** Describes the 3D scene for screen readers (the canvas is an image with this label). */
  label: string;
  chapters: Chapter[];
  /** Height of the scroll track in screen heights: desktop, mobile (below 768 px). Not used with `driver="steps"`. */
  trackSvh?: [number, number];
  /**
   * What moves the camera. `scroll` (default): the page scroll, as in WonderWorld. `steps`: no scroll track, the chapter controls
   * (and `goTo`) move between stations, for modules that are a set of places. The camera, the atmosphere and the controls are the same.
   */
  driver?: 'scroll' | 'steps';
  /** Station to start at with `driver="steps"`. */
  initialIndex?: number;
  /** Rendered inside the canvas. */
  scene: (ctx: SceneCtx) => ReactNode;
  /** Plain DOM drawn over the canvas. Give interactive elements `pointer-events-auto`. */
  hud?: (ctx: HudCtx) => ReactNode;
  /** The 2D alternative shown when WebGL is missing or fails. */
  fallback: ReactNode;
  camera?: CamConfig;
  background?: string;
  /** Bloom strength (default 0.9). */
  bloom?: number;
  /** Everything that can be done in the scene, as real buttons and links (the keyboard twin). Every Pickable needs one. */
  actions?: DockAction[];
  /** Called when a dock item gains or loses focus or hover, so the scene can highlight the matching object. */
  onHighlight?: (id: string | null) => void;
  /** Ask for real shadows. They are only drawn on the high quality tier; other tiers should use soft contact shadows. */
  shadows?: boolean;
}

function useIsMobile(): boolean {
  const query = '(max-width: 767px)';
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMobile(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return mobile;
}

/**
 * The frame for an immersive route: a tall scroll track that holds a sticky, full-height canvas.
 * Scrolling the page moves the story. The HUD is plain DOM above the canvas, so it stays accessible.
 * One stage per route.
 */
export function WorldStage({ testId, label, chapters, trackSvh = [100, 100], driver = 'scroll', initialIndex = 0, scene, hud, fallback, camera, background = '#0a0630', bloom, actions, onHighlight, shadows = false }: Props) {
  const q = useQuality();
  const calm = useSettings((s) => s.calmMotion);
  const locale = useSettings((s) => s.locale);
  const mobile = useIsMobile();
  const afterId = useId();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const ats = useMemo(() => chapters.map((c) => c.at), [chapters]);
  const steps = driver === 'steps';
  // Both directors are always called (hooks cannot be conditional); the one that is not in charge is switched off.
  const scrolled = useScrollDirector({ track, stage, ats, enabled: q.webgl && !steps, calm });
  const stepped = useStepDirector({ ats, initial: initialIndex });
  const { progress, index, goTo } = steps ? stepped : scrolled;
  const smooth = useRef(0);
  const [paused, setPaused] = useState(false);
  const post = q.quality !== 'low'; // the low tier skips the effects composer entirely

  // Stop drawing while the whole track is scrolled out of view, so a stage nobody can see costs no battery or GPU.
  useEffect(() => {
    const el = track.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setPaused(e.intersectionRatio === 0), { threshold: [0, 0.001] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const ctx: SceneCtx = { progress, smooth, index, goTo, calm, quality: q, chapters };
  const svh = mobile ? trackSvh[1] : trackSvh[0];

  const skip = (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(afterId)?.focus();
  };

  return (
    <>
      <div ref={track} className="relative" style={{ height: q.webgl && !steps ? `${svh}svh` : undefined }} data-chapter={index} data-post={post && q.webgl ? 'true' : 'false'}>
        <a className="world-skip" href={`#${afterId}`} onClick={skip}>
          {translate('world.skipScene', locale)}
        </a>
        <section ref={stage} className="world-stage" style={q.webgl ? undefined : { height: 'min(62svh, 30rem)' }}>
          <SceneCanvas className="absolute inset-0" label={label} pageScroll post={post} paused={paused} shadows={shadows && q.quality === 'high'} testId={testId} camera={camera} background={background} fallback={fallback}>
            <ProgressSmoother raw={progress} smooth={smooth} calm={calm} />
            <PerfProbe />
            {scene(ctx)}
            {post && <WorldEffects quality={q.quality} bloom={bloom} />}
          </SceneCanvas>
          <div className="pointer-events-none absolute inset-0 z-10">
            {hud?.({ index, goTo, chapters, calm, webgl: q.webgl })}
            {q.webgl && actions && actions.length > 0 && (
              <div className="absolute right-3 top-3 sm:right-5 sm:top-4">
                <ActionDock actions={actions} onHighlight={onHighlight} />
              </div>
            )}
            {/* without WebGL there is nothing to scroll through, so the chapter controls would do nothing: leave them out */}
            {q.webgl && (
              <div className="world-hud-bottom flex justify-center px-3">
                <ChapterNav chapters={chapters} index={index} onGo={goTo} />
              </div>
            )}
          </div>
        </section>
      </div>
      {/* Where the skip link lands: the first thing after the 3D scene. */}
      <div id={afterId} tabIndex={-1} className="outline-none" />
    </>
  );
}
