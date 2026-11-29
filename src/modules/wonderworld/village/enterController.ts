/** How long the fly-through lasts before the module opens, in milliseconds. */
export const FLIGHT_MS = 1100;
/** In calm mode there is no flight, only a short fade. */
export const CALM_FADE_MS = 150;

interface Options {
  calm: boolean;
  /** Opens the module. Called exactly once per controller, from a timer, so a dropped frame can never leave the page stuck. */
  navigate: (path: string) => void;
  /** Starts the visual flight (the camera pose override) or the fade. */
  onStart: (path: string, calm: boolean) => void;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
}

/**
 * The shared "step through the door" behaviour. The 3D click, the HUD button, the dock and the keyboard all call `start`.
 * Pure of React and three.js, so the timing is unit tested.
 */
export function createEnterController({ calm, navigate, onStart, setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (id) => clearTimeout(id as ReturnType<typeof setTimeout>) }: Options) {
  let started = false;
  let timer: unknown = null;
  return {
    start(path: string): boolean {
      if (started) return false;
      started = true;
      onStart(path, calm);
      timer = setTimer(() => {
        timer = null;
        navigate(path);
      }, calm ? CALM_FADE_MS : FLIGHT_MS);
      return true;
    },
    /** For unmounting: stops a pending navigation. */
    cancel() {
      if (timer !== null) clearTimer(timer);
      timer = null;
    },
    get started() {
      return started;
    },
  };
}
