import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { SceneCanvas, SceneFallback, useQuality } from '@/three/SceneCanvas';
import { WonderWorldScene } from '@/three/scenes/WonderWorldScene';
import { useAmbient } from '@/three/useAmbient';
import { Button } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { SettingsPanel } from '@/components/layout/SettingsPanel';
import { MODULES } from '@/content/modules';
import { useSettings } from '@/store/useSettings';
import { translate } from '@/lib/i18n';

export default function Welcome() {
  const nav = useNavigate();
  const q = useQuality();
  const calm = useSettings((s) => s.calmMotion);
  const locale = useSettings((s) => s.locale);
  const sound = useSettings((s) => s.sound);
  const setSound = useSettings((s) => s.setSound);
  const [diving, setDiving] = useState(false);
  const [fade, setFade] = useState(false);
  const [settings, setSettings] = useState(false);
  const [paused, setPaused] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  useAmbient('wonder');

  // Scroll through the tall track = walk down the path. The camera reads this value every frame (no React re-renders).
  const { scrollYProgress: rawProgress } = useScroll({ target: track, offset: ['start start', 'end end'] });
  // Without WebGL the track is only one screen tall, which makes the raw progress meaningless (it resolves to 1).
  // Pin it to 0 there so the opening text stays visible and the closing panel stays hidden.
  const scrollYProgress = useTransform(rawProgress, (v) => (q.webgl ? v : 0));
  const textOpacity = useTransform(scrollYProgress, [0, 0.14, 0.3], [1, 1, 0]);
  const textY = useTransform(scrollYProgress, [0, 0.3], [0, -36]);
  const textVis = useTransform(textOpacity, (v) => (v > 0.04 ? 'visible' : 'hidden'));
  const endOpacity = useTransform(scrollYProgress, [0.66, 0.86], [0, 1]);
  const endY = useTransform(scrollYProgress, [0.66, 0.86], [28, 0]);
  const endVis = useTransform(endOpacity, (v) => (v > 0.04 ? 'visible' : 'hidden'));
  const cueOpacity = useTransform(scrollYProgress, [0, 0.06], [1, 0]);

  // Stop drawing when the whole hero is scrolled out of view (saves battery and GPU).
  useEffect(() => {
    const el = track.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    // intersectionRatio === 0 also covers "only touching the viewport edge", which isIntersecting reports as visible
    const io = new IntersectionObserver(([e]) => setPaused(e.intersectionRatio === 0), { threshold: [0, 0.001] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Navigation happens exactly once, and every pending timer is cancelled when this page unmounts,
  // so a late failsafe can never pull the child back to /world from another page.
  const navigated = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  const go = useCallback(() => {
    if (navigated.current) return;
    navigated.current = true;
    nav('/world');
  }, [nav]);
  const enter = useCallback(() => {
    if (diving || fade) return;
    if (calm || !q.webgl) {
      setFade(true);
      later(go, 450);
    } else {
      setDiving(true);
      // Failsafe: the dive normally finishes in about 2 s. On a very slow device never leave the child waiting.
      later(() => setFade(true), 4200);
      later(go, 4600);
    }
  }, [calm, diving, fade, go, later, q.webgl]);
  const onDiveDone = useCallback(() => {
    setFade(true);
    later(go, 350);
  }, [go, later]);

  const explore = () => document.getElementById('discover')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  const post = q.quality !== 'low';

  return (
    <div>
      <div ref={track} className={q.webgl ? 'relative h-[250svh] md:h-[290svh]' : 'relative min-h-[100svh]'}>
        <section className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#0a0630]" aria-labelledby="hero-title">
          <SceneCanvas
            className="absolute inset-0"
            label="A glowing night-time pumpkin village with floating ghosts, lanterns, a winding path and a magical portal"
            pageScroll
            shadows={q.quality !== 'low'}
            post={post}
            paused={paused}
            testId="landing-scene"
            fallback={<SceneFallback emojis={['🎃', '👻', '🏮', '🦋', '⭐', '☁️', '🏡', '🌙', '✨']} from="#0a0630" to="#7c3a9a" />}
          >
            <WonderWorldScene diving={diving} onEnter={enter} onDiveDone={onDiveDone} progress={scrollYProgress} skipIntro={calm || !q.webgl} post={post} />
          </SceneCanvas>

          {/* soft readability scrims: they never cover the middle of the scene */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] md:hidden" style={{ background: 'linear-gradient(to top, rgba(10,6,48,.92), rgba(10,6,48,.55) 55%, rgba(10,6,48,0))' }} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 hidden w-[56%] md:block" style={{ background: 'linear-gradient(to right, rgba(10,6,48,.88), rgba(10,6,48,.55) 55%, rgba(10,6,48,0))' }} />

          <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <span className="flex items-center gap-2 font-display text-xl font-extrabold">
              <span aria-hidden="true" className="text-3xl">🎃</span> HALLOWONDER
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setSound(!sound)} aria-pressed={sound} aria-label={sound ? 'Turn sound off' : 'Turn sound on'}>
                <span aria-hidden="true">{sound ? '🔊' : '🔈'}</span>
                <span className="hidden whitespace-nowrap sm:inline">{sound ? 'Sound on' : 'Sound off'}</span>
              </Button>
              <Button variant="ghost" size="sm" className="btn-icon" onClick={() => setSettings(true)} aria-label="Settings">⚙️</Button>
            </div>
          </header>

          <motion.div className="absolute inset-0 z-10" animate={{ opacity: diving ? 0 : 1 }} transition={{ duration: 0.8 }} style={{ pointerEvents: diving ? 'none' : undefined }}>
            {/* opening text: sits on the left (wide screens) or the bottom (tall screens), clear of the portal and characters */}
            <motion.div className="pointer-events-none absolute inset-0 flex items-end px-5 pb-7 md:items-center md:px-12 md:pb-0" style={{ opacity: textOpacity, y: textY, visibility: textVis }}>
              <motion.div className="pointer-events-auto max-w-xl" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: calm ? 0.2 : 0.9, delay: calm ? 0 : 2.2 }}>
                <p className="font-display text-sm font-bold uppercase tracking-[0.3em] text-gold">Welcome to</p>
                <h1 id="hero-title" className="text-shadow-glow text-5xl font-extrabold leading-none sm:text-6xl lg:text-7xl">HALLOWONDER</h1>
                <p className="mt-1 font-display text-xl font-bold text-pink sm:text-2xl">{translate('app.tagline', locale)}</p>
                <p className="mt-3 hidden max-w-md text-lg text-white sm:block" style={{ textShadow: '0 2px 12px rgba(10,6,48,.8)' }}>
                  What if Halloween was not about fear, but about discovering happiness, imagination, friendship and magical possibilities?
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button onClick={enter} className="text-xl" data-testid="enter-world">
                    <span aria-hidden="true">🌀</span> {translate('cta.enter', locale)}
                  </Button>
                  <Button variant="ghost" onClick={explore} data-testid="explore-btn">
                    <span aria-hidden="true">🔭</span> {translate('cta.explore', locale)}
                  </Button>
                </div>
                <motion.p className="mt-4 flex items-center gap-2 text-sm font-semibold text-lavender" style={{ opacity: cueOpacity }}>
                  <span aria-hidden="true" className="animate-floaty text-lg">↓</span> Scroll to walk the path, or tap the glowing portal
                </motion.p>
              </motion.div>
            </motion.div>

            {/* closing call to action near the portal, after you have walked the path */}
            <motion.div className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center px-4 text-center md:bottom-10" style={{ opacity: endOpacity, y: endY, visibility: endVis }}>
              <div className="pointer-events-auto rounded-3xl px-6 py-4" style={{ background: 'rgba(10,6,48,.55)', backdropFilter: 'blur(6px)' }}>
                <p className="font-display text-2xl font-extrabold text-shadow-glow">The portal is open</p>
                <p className="mb-3 text-base text-lavender">Step through to meet your friends.</p>
                <Button onClick={enter} className="text-xl" data-testid="enter-world-end">
                  <span aria-hidden="true">🌀</span> {translate('cta.enter', locale)}
                </Button>
              </div>
            </motion.div>
          </motion.div>

          {/* opening fade from darkness, so the first frames never flash */}
          <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 bg-[#0a0630]" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: calm ? 0.2 : 1.8, delay: 0.1 }} />
          {/* hand-off into the page below */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-28" style={{ background: 'linear-gradient(to top, #35248a, rgba(53,36,138,0))' }} />

          <AnimatePresence>
            {fade && <motion.div className="fixed inset-0 z-50 bg-[#0a0630]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} aria-hidden="true" />}
          </AnimatePresence>
        </section>
      </div>

      <section id="discover" className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="discover-title">
        <Reveal>
          <h2 id="discover-title" className="text-center text-4xl font-extrabold">Eight magical modules, one happy universe</h2>
          <p className="mx-auto mt-2 max-w-2xl text-center text-lg text-lavender">Ghosts are friends, haunted houses are cosy homes and dark forests are friendship forests. Pick a doorway to begin.</p>
        </Reveal>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((m, i) => (
            <li key={m.id}>
              <Reveal delay={i * 0.05}>
                <Link to={m.path} className="group flex h-full flex-col gap-2 rounded-[28px] p-5 transition-transform hover:-translate-y-1" style={{ background: `linear-gradient(135deg, ${m.from}, ${m.to})`, color: m.ink }}>
                  <span className="text-5xl transition-transform group-hover:scale-110" aria-hidden="true">{m.emoji}</span>
                  <span className="font-display text-sm font-bold opacity-80">Module {m.number}</span>
                  <span className="font-display text-2xl font-extrabold">{m.name}</span>
                  <span className="text-base font-medium">{m.blurb}</span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
        <Reveal>
          <div className="glass mt-12 grid items-center gap-6 p-8 md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="text-3xl font-extrabold">🌍 One World, Many Celebrations, Endless Happiness</h2>
              <p className="mt-2 text-lg">Spin the WonderMap globe and visit London, Dublin, Salem, Mexico and Tokyo. You will meet friendly characters and learn how real communities celebrate, remember and share happiness. Not every place celebrates Halloween, and that is part of the magic.</p>
            </div>
            <Button onClick={enter}>Start your journey</Button>
          </div>
        </Reveal>
      </section>

      <SettingsPanel open={settings} onClose={() => setSettings(false)} />
    </div>
  );
}
