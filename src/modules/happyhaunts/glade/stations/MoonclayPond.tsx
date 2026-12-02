import { useMemo } from 'react';
import { Billboard } from '@react-three/drei';
import { PATTERNS } from '@/content/paints';
import { Pickable } from '@/three/world/Pickable';
import { SignText } from '@/three/world/SignText';
import { useDrag } from '@/three/interaction/useDrag';
import type { CharacterDraft } from '../../data';
import { appliesTo, RANGES, type ShapeKey } from '../../sculpt/shape';
import { heroStandAt, STATION_BY_ID } from '../gladeLayout';
import { stationIndex } from '../journey';

const base = STATION_BY_ID.pond;
const stand = heroStandAt(stationIndex('pond'));

interface Props {
  draft: CharacterDraft;
  onPaint: (patternId: string) => void;
  registerActions: (actions: { id: string; label: string; onPress: () => void }[]) => void;
}

interface DragZoneProps {
  species: CharacterDraft['species'];
  onDragPart: (key: ShapeKey, delta: number) => void;
}

// Generously sized so a drag is never a near-miss: a careful anatomical fit is a nice-to-have, reliably draggable is not.
// Order matters: later zones are drawn (and hit-tested) last, so the small, precise zones go after the big body zone.
const DRAG_ZONES: { key: ShapeKey; pos: [number, number, number]; r: number }[] = [
  { key: 'height', pos: [0, 1.0, 0.1], r: 0.95 },
  { key: 'width', pos: [0, 0.55, 0.1], r: 0.62 },
  { key: 'head', pos: [0, 1.25, 0.45], r: 0.5 },
  { key: 'eyes', pos: [0, 0.78, 0.62], r: 0.26 },
  { key: 'cheeks', pos: [0.32, 0.65, 0.52], r: 0.22 },
  { key: 'ears', pos: [0.4, 1.4, 0.1], r: 0.3 },
  { key: 'tail', pos: [0, 0.6, -0.65], r: 0.38 },
];

/** A drag handle on one body part: dragging up or right grows it, down or left shrinks it. */
function DragHandle({ zone, species, onDragPart }: { zone: (typeof DRAG_ZONES)[number]; species: CharacterDraft['species']; onDragPart: DragZoneProps['onDragPart'] }) {
  const r = RANGES[zone.key];
  const drag = useDrag({
    onMove: (d) => onDragPart(zone.key, (d.ddx - d.ddy) * (r.max - r.min) * 0.01),
  });
  if (!appliesTo(species, zone.key)) return null;
  return (
    <mesh position={zone.pos} {...drag}>
      <sphereGeometry args={[zone.r, 10, 8]} />
      {/* a faint lavender glow marks where to drag, visible but not a solid, opaque ball sitting on the friend */}
      <meshBasicMaterial color="#e3d4ff" transparent opacity={0.16} depthWrite={false} />
    </mesh>
  );
}

/** The drag zones alone, in the friend's own local space (scale 1, since `CharacterModel` is already scaled 1.15 by
 * `HeroFriend` and these zones are meant to be rendered as its sibling, inside the same group). */
export function MoonclayDragZones({ species, onDragPart }: DragZoneProps) {
  return (
    <group scale={1.3}>
      {DRAG_ZONES.map((z) => (
        <DragHandle key={z.key} zone={z} species={species} onDragPart={onDragPart} />
      ))}
    </group>
  );
}

/** Moonclay Pond: mould the friend's shape by dragging its parts (sliders are the HUD twin), and paint a pattern.
 * The drag zones themselves live in `MoonclayDragZones`, rendered inside `HeroFriend` (see `GladeScene`), so they are
 * always exactly where the visible character is. */
export function MoonclayPond({ draft, onPaint, registerActions }: Props) {
  const pots = useMemo(
    () =>
      PATTERNS.map((p, i) => {
        const a = (i / PATTERNS.length) * Math.PI * 2 + base.signYaw;
        return { p, x: stand.x + Math.cos(a) * 1.8, z: stand.z + Math.sin(a) * 1.8 };
      }),
    [],
  );

  useMemo(() => {
    registerActions(PATTERNS.map((p) => ({ id: `paint-${p.id}`, label: `Pattern: ${p.label}`, onPress: () => onPaint(p.id) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <group>
      <SignText position={[stand.x, 2.6, stand.z]} rotation={[0, base.signYaw, 0]} fontSize={0.22} maxWidth={3}>
        {'Moonclay Pond\nDrag to mould, tap a pot to paint'}
      </SignText>
      {/* the turntable ring the friend stands on, exactly where the friend stands */}
      <mesh position={[stand.x, 0.02, stand.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.1, 1.3, 32]} />
        <meshStandardMaterial color="#c9a8e8" emissive="#c9a8e8" emissiveIntensity={0.3} />
      </mesh>
      {/* the drag zones themselves are rendered as a sibling inside HeroFriend (see GladeScene), not here, so they are
          guaranteed to be exactly where the visible character is, however the walker positions and faces it. */}
      {pots.map(({ p, x, z }) => (
        <Pickable key={p.id} id={`paint-${p.id}`} onPick={() => onPaint(p.id)} position={[x, 0.3, z]}>
          <mesh>
            <cylinderGeometry args={[0.22, 0.26, 0.3, 12]} />
            <meshStandardMaterial color={p.id === 'none' ? '#f4eee0' : '#7a5aa0'} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.16, 10, 8]} />
            <meshStandardMaterial color={draft.shape?.patternColor ?? '#ff8a1f'} emissive={draft.shape?.patternColor ?? '#ff8a1f'} emissiveIntensity={p.id === draft.shape?.pattern ? 0.7 : 0.1} />
          </mesh>
          <Billboard position={[0, 0.5, 0]}>
            <SignText fontSize={0.11} maxWidth={1}>
              {p.label}
            </SignText>
          </Billboard>
        </Pickable>
      ))}
    </group>
  );
}
