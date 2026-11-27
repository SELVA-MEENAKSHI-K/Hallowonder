import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { SceneCanvas, useQuality, type CamConfig } from '../SceneCanvas';
import { useSettings } from '@/store/useSettings';
import { ChapterNav } from './ChapterNav';
import { PerfProbe } from './PerfProbe';
import { ProgressSmoother } from './ProgressSmoother';
import { WorldEffects } from './WorldEffects';
import { useScrollDirector } from './useScrollDirector';
import type { Chapter } from './chapters';

/** What scene code receives. Pass it down as props: React context does not cross the R3F canvas boundary. */
export interface SceneCtx {
  /** Raw scroll progress 0..1 (ref: read it in useFrame). */
  progress: MutableRefObject<number>;
  /** Damped progress. The camera and the atmosphere use this one. */
  smooth: MutableRefObject<number>;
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
  label: string;
  chapters: Chapter[];
  /** Height of the scroll track in screen heights (desktop, mobile). */
  trackSvh: [number, number];
  scene: (ctx: SceneCtx) => ReactNode;
  hud?: (ctx: HudCtx) => ReactNode;
  fallback: ReactNode;
  camera?: CamConfig;
  background?: string;
  bloom?: number;
}

/**
 * The frame for an immersive route: a tall scroll track holding a sticky full-height canvas.
 * Scrolling the page moves the story. The HUD sits on top and is plain DOM, so it is accessible.
 */
export function WorldStage({ testId, label, chapters, trackSvh, scene, hud, fallback, camera, background = '#0a0630', bloom }: Props) {
  const q = useQuality();
  const calm = useSettings((s) => s.calmMotion);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const ats = useMemo(() => chapters.map((c) => c.at), [chapters]);
  const { progress, index, goTo } = useScrollDirector({ track, stage, ats, enabled: q.webgl, calm });
  const smooth = useRef(0);
  const [paused, setPaused] = useState(false);
  const post = q.quality !== 'low';
  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

  // stop drawing when the whole stage is scrolled out of view (saves battery and GPU)
  useEffect(() => {
    const el = track.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setPaused(e.intersectionRatio === 0), { threshold: [0, 0.001] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const ctx: SceneCtx = { progress, smooth, calm, quality: q, chapters };
  const svh = mobile ? trackSvh[1] : trackSvh[0];

  return (
    <div ref={track} className="relative" style={{ height: q.webgl ? `${svh}svh` : undefined }} data-chapter={index}>
      <section ref={stage} className="world-stage" aria-label={label}>
        <SceneCanvas className="absolute inset-0" label={label} pageScroll post={post} paused={paused} testId={testId} camera={camera} background={background} fallback={fallback}>
          <ProgressSmoother raw={progress} smooth={smooth} calm={calm} />
          {scene(ctx)}
          <PerfProbe />
          {post && <WorldEffects quality={q.quality} bloom={bloom} />}
        </SceneCanvas>
        <div className="pointer-events-none absolute inset-0 z-10">
          {hud?.({ index, goTo, chapters, calm, webgl: q.webgl })}
          <div className="world-hud-bottom flex justify-center px-3">
            <ChapterNav chapters={chapters} index={index} onGo={goTo} />
          </div>
        </div>
      </section>
    </div>
  );
}
