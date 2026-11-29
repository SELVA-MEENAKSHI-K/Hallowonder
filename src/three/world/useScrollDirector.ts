import { useCallback, useEffect, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { chapterIndex, scrollTarget } from './chapters';

gsap.registerPlugin(ScrollTrigger);

interface Options {
  track: RefObject<HTMLElement>;
  stage: RefObject<HTMLElement>;
  /** Scroll position of each chapter. Pass a stable (memoised) array. */
  ats: readonly number[];
  /** false when there is no WebGL: there is no scroll track, chapters switch directly. */
  enabled: boolean;
  calm: boolean;
}

export interface ScrollDirector {
  /** Raw scroll progress 0..1. A ref: scene code reads it inside the render loop, so scrolling never re-renders React. */
  progress: MutableRefObject<number>;
  /** The chapter nearest to the scroll position. State, but it changes only when progress crosses a midpoint between chapters. */
  index: number;
  /** Scroll to chapter `i` (smoothly, or instantly with calm motion). Without WebGL it just switches the index. */
  goTo: (i: number) => void;
}

/**
 * Connects the page scroll to a 0..1 progress value with GSAP ScrollTrigger.
 * The progress is 0 when the track's top reaches the stage's sticky offset and 1 when the track's bottom reaches the
 * bottom of the viewport, which is exactly the range over which the sticky stage stays pinned.
 */
export function useScrollDirector({ track, stage, ats, enabled, calm }: Options): ScrollDirector {
  const progress = useRef(0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!enabled) {
      progress.current = 0;
      return;
    }
    const el = track.current;
    const st = stage.current;
    if (!el || !st) return;
    const stickyTop = () => parseFloat(getComputedStyle(st).top) || 0;
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: () => `top ${stickyTop()}px`,
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        progress.current = self.progress;
        const i = chapterIndex(self.progress, ats);
        setIndex((prev) => (prev === i ? prev : i));
      },
      onRefresh: (self) => {
        progress.current = self.progress;
      },
    });
    progress.current = trigger.progress;
    setIndex(chapterIndex(trigger.progress, ats));
    // Layout settles after mount (fonts, the sticky stage), so measure again once it has.
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    void document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => {
      cancelAnimationFrame(raf);
      trigger.kill();
    };
  }, [enabled, ats, track, stage]);

  const goTo = useCallback(
    (i: number) => {
      const target = Math.max(0, Math.min(ats.length - 1, i));
      if (!enabled) {
        setIndex(target);
        return;
      }
      const el = track.current;
      const st = stage.current;
      if (!el || !st) return;
      const stickyTop = parseFloat(getComputedStyle(st).top) || 0;
      const y = scrollTarget(ats[target], el.getBoundingClientRect().top, el.offsetHeight, st.offsetHeight, stickyTop, window.scrollY);
      window.scrollTo({ top: y, behavior: calm ? 'instant' : 'smooth' });
    },
    [ats, calm, enabled, stage, track],
  );

  return { progress, index, goTo };
}
