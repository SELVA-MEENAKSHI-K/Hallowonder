import { Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';

export interface CamConfig {
  position?: [number, number, number];
  fov?: number;
  near?: number;
  far?: number;
}
import { PerformanceMonitor } from '@react-three/drei';
import { getCapabilities, qualityScale, type Quality } from '@/lib/device';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Loader } from '@/components/ui/Loader';

/** Query params for QA: ?nogl=1 forces the 2D fallback, ?quality=low|medium|high overrides the tier. */
function overrides(): { nogl: boolean; quality?: Quality } {
  const p = new URLSearchParams(window.location.search);
  const q = p.get('quality');
  return { nogl: p.get('nogl') === '1', quality: q === 'low' || q === 'medium' || q === 'high' ? q : undefined };
}

export function useQuality() {
  const caps = getCapabilities();
  const o = overrides();
  const quality = o.quality ?? caps.quality;
  return useMemo(() => ({ quality, ...qualityScale(quality), webgl: caps.webgl && !o.nogl, coarse: caps.coarsePointer }), [quality, caps.webgl, caps.coarsePointer, o.nogl]);
}

interface Props {
  children: ReactNode;
  fallback: ReactNode;
  camera?: CamConfig;
  className?: string;
  label: string;
  /** Allow vertical page scrolling when touching the canvas (use for decorative/hub scenes). */
  pageScroll?: boolean;
  shadows?: boolean;
  background?: string;
  testId?: string;
  /** Optional: composer-based post-processing is used. Disables MSAA and the renderer's own tone mapping (the ToneMapping effect does it). */
  post?: boolean;
  /** Optional: stop rendering (e.g. when the canvas is scrolled out of view). */
  paused?: boolean;
}

/** Every 3D scene mounts through here: capability check, error boundary, loader, 2D fallback. */
export function SceneCanvas({ children, fallback, camera, className = '', label, pageScroll, background = '#1c1450', testId, shadows, post, paused }: Props) {
  const q = useQuality();
  const [lost, setLost] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [dpr, setDpr] = useState<number>(q.dpr[1]);
  useEffect(() => setLost(false), [label]);

  if (!q.webgl || lost) {
    return (
      <div className={className} role="img" aria-label={`${label} (picture version)`} data-testid={testId} data-fallback="true">
        {fallback}
      </div>
    );
  }
  return (
    <div className={`${/\babsolute\b/.test(className) ? '' : 'relative'} ${className}`} role="img" aria-label={label} data-testid={testId} data-fallback="false" style={{ touchAction: pageScroll ? 'pan-y' : 'none' }}>
      <ErrorBoundary
        fallback={() => <>{fallback}</>}
        resetKey={String(attempt)}
        onError={() => {
          // Transient mount/unmount races inside the 3D library: remount up to twice before showing the 2D picture.
          if (attempt < 2) setTimeout(() => setAttempt((a) => a + 1), 60);
          else setLost(true);
        }}
      >
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center"><Loader label="Opening the magic window…" /></div>}>
          <Canvas
            camera={{ position: [0, 3, 9], fov: 50, near: 0.1, far: 120, ...camera }}
            dpr={[q.dpr[0], dpr]}
            shadows={shadows}
            frameloop={paused ? 'never' : 'always'}
            gl={{ antialias: post ? false : q.antialias, powerPreference: 'high-performance', alpha: false, ...(post ? { toneMapping: THREE.NoToneMapping } : {}) }}
            onCreated={({ gl, scene }) => {
              gl.setClearColor(background);
              scene.background = null;
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setLost(true);
              });
            }}
          >
            <PerformanceMonitor onDecline={() => setDpr(1)} />
            {children}
          </Canvas>
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

/** Pretty 2D picture used when WebGL is missing, fails, or the device is too weak. */
export function SceneFallback({ emojis, text, from = '#3a2a8c', to = '#7c4dff' }: { emojis: string[]; text?: string; from?: string; to?: string }) {
  return (
    <div className="relative flex h-full min-h-[260px] w-full items-center justify-center overflow-hidden rounded-[inherit]" style={{ background: `linear-gradient(180deg, ${from}, ${to})` }}>
      <div className="absolute inset-0" aria-hidden="true">
        {emojis.map((e, i) => (
          <span key={i} className="absolute animate-floaty text-5xl md:text-6xl" style={{ left: `${(i * 37 + 8) % 85}%`, top: `${(i * 23 + 10) % 65}%`, animationDelay: `${i * 0.6}s` }}>
            {e}
          </span>
        ))}
      </div>
      {text && <p className="relative z-10 max-w-sm rounded-2xl bg-black/30 p-4 text-center font-semibold backdrop-blur">{text}</p>}
    </div>
  );
}
