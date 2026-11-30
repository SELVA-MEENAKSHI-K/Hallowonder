import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ACCESSORIES, ANIMATIONS, COSTUMES, EXPRESSIONS, SPECIES } from '@/content/characters';
import { CharacterModel } from '@/three/CharacterModel';
import type { AnimationKind, CharacterShape, Expression, Species } from '@/types';

/**
 * DEVELOPMENT ONLY. A rig lab: every costume, accessory, expression and idle move of one species on one screen, with the clock frozen
 * so two renders of the same code are identical to the pixel. It exists to prove that a change to the shared character rig
 * does not change how any other module draws a friend. Use with scripts/rig-compare.mjs. Not part of the production build.
 */
declare global {
  interface Window {
    __hwRigReady?: boolean;
  }
}

interface Variant {
  key: string;
  costume: string;
  accessory: string;
  expression: Expression;
  animation: AnimationKind;
  shape?: CharacterShape;
}

function variants(): Variant[] {
  const base = { costume: 'none', accessory: 'none', expression: 'happy' as Expression, animation: 'float' as AnimationKind };
  const out: Variant[] = [{ key: 'default', ...base }];
  COSTUMES.filter((c) => c.id !== 'none').forEach((c) => out.push({ key: `costume-${c.id}`, ...base, costume: c.id }));
  ACCESSORIES.filter((a) => a.id !== 'none').forEach((a) => out.push({ key: `accessory-${a.id}`, ...base, accessory: a.id }));
  EXPRESSIONS.filter((e) => e.id !== 'happy').forEach((e) => out.push({ key: `expression-${e.id}`, ...base, expression: e.id }));
  ANIMATIONS.filter((a) => a.id !== 'float').forEach((a) => out.push({ key: `animation-${a.id}`, ...base, animation: a.id }));
  return out;
}

/** Holds the clock still, before any character reads it, so every frame is the same frame. Also reports when it is safe to take a picture. */
function FrozenClock() {
  const frames = useRef(0);
  useFrame((s) => {
    s.clock.elapsedTime = 1;
  }, -100);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 40) window.__hwRigReady = true;
  }, -50);
  return null;
}

/** The HappyHaunts moulding options, one per tile, so they can be looked at on every species. */
function shapedVariants(): Variant[] {
  const base = { costume: 'none', accessory: 'none', expression: 'happy' as Expression, animation: 'float' as AnimationKind };
  const plain: CharacterShape = { height: 1, width: 1, head: 1, ears: 1, tail: 1, eyes: 1, cheeks: 0.4, pattern: 'none', patternColor: '#ff8a1f' };
  const mk = (key: string, patch: Partial<CharacterShape>, extra: Partial<Variant> = {}): Variant => ({ key, ...base, ...extra, shape: { ...plain, ...patch } });
  return [
    mk('default', {}),
    mk('tall', { height: 1.2 }),
    mk('short', { height: 0.85 }),
    mk('wide', { width: 1.25 }),
    mk('thin', { width: 0.85 }),
    mk('big-head', { head: 1.25 }),
    mk('small-head', { head: 0.85 }),
    mk('big-ears', { ears: 1.5 }),
    mk('small-ears', { ears: 0.6 }),
    mk('big-tail', { tail: 1.5 }),
    mk('small-tail', { tail: 0.6 }),
    mk('big-eyes', { eyes: 1.25 }),
    mk('no-cheeks', { cheeks: 0 }),
    mk('full-cheeks', { cheeks: 1 }),
    mk('spots', { pattern: 'spots' }),
    mk('stripes', { pattern: 'stripes', patternColor: '#7c4dff' }),
    mk('stars', { pattern: 'stars', patternColor: '#ffd24a' }),
    mk('tall-hat', { height: 1.2, head: 1.15 }, { accessory: 'wizard-hat' }),
    mk('wide-cape', { width: 1.25 }, { costume: 'cape' }),
  ];
}

export default function RigLab() {
  const params = new URLSearchParams(window.location.search);
  const sp = (SPECIES.some((s) => s.id === params.get('species')) ? params.get('species') : 'ghost') as Species;
  const shaped = params.get('mode') === 'shaped';
  const colorParam = params.get('color') ?? '';
  const bodyColor = /^[0-9a-fA-F]{6}$/.test(colorParam) ? `#${colorParam}` : '#ffb3d1';
  const list = useMemo(() => (shaped ? shapedVariants() : variants()), [shaped]);
  const cols = 7;
  return (
    <div style={{ background: '#4c2fa8', width: 1600, height: 760 }} data-testid="rig-lab" data-species={sp}>
      <Canvas dpr={1} camera={{ position: [0, 0, 15.5], fov: 34 }} gl={{ antialias: true, preserveDrawingBuffer: true }} style={{ width: 1600, height: 760 }}>
        <color attach="background" args={['#4c2fa8']} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 8, 6]} intensity={1.6} />
        <FrozenClock />
        {list.map((v, i) => (
          <CharacterModel
            key={v.key}
            species={sp}
            color={bodyColor}
            accent="#7c4dff"
            expression={v.expression}
            animation={v.animation}
            costume={v.costume}
            accessory={v.accessory}
            shape={v.shape}
            position={[((i % cols) - (cols - 1) / 2) * 2.3, (1 - Math.floor(i / cols)) * 2.2, 0]}
          />
        ))}
      </Canvas>
    </div>
  );
}
