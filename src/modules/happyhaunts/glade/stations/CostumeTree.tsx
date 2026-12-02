import { useMemo } from 'react';
import { Billboard } from '@react-three/drei';
import { ACCESSORIES, COSTUMES, EXPRESSIONS } from '@/content/characters';
import { Pickable } from '@/three/world/Pickable';
import { SignText } from '@/three/world/SignText';
import type { CharacterDraft } from '../../data';
import { STATION_BY_ID } from '../gladeLayout';

const base = STATION_BY_ID.tree;

interface Props {
  draft: CharacterDraft;
  onToggleCostume: (id: string) => void;
  onToggleAccessory: (id: string) => void;
  onExpression: (id: CharacterDraft['expression']) => void;
  registerActions: (actions: { id: string; label: string; onPress: () => void }[]) => void;
}

/** Costume Tree: tap an ornament hanging from the tree to wear it (tap again to take it off), and tap a face
 * bubble to change the expression. No mirror: the friend's live preview is the mirror. */
export function CostumeTree({ draft, onToggleCostume, onToggleAccessory, onExpression, registerActions }: Props) {
  const costumeOrnaments = useMemo(
    () =>
      COSTUMES.filter((c) => c.id !== 'none').map((c, i) => {
        const a = (i / 5) * Math.PI * 1.1 - 0.55 + base.signYaw;
        return { c, x: base.x + Math.cos(a) * 2.2, y: 2.4 + Math.sin(i * 1.7) * 0.4, z: base.z + Math.sin(a) * 2.2 };
      }),
    [],
  );
  const accessoryOrnaments = useMemo(
    () =>
      ACCESSORIES.filter((a) => a.id !== 'none').map((a, i) => {
        const ang = (i / 7) * Math.PI * 1.3 - 0.65 + base.signYaw;
        return { a, x: base.x + Math.cos(ang) * 2.7, y: 2.0 + Math.sin(i * 2.1) * 0.5, z: base.z + Math.sin(ang) * 2.7 };
      }),
    [],
  );
  const bubbles = useMemo(
    () =>
      EXPRESSIONS.map((e, i) => {
        const a = (i / EXPRESSIONS.length) * Math.PI * 2 + base.signYaw;
        return { e, x: base.x + Math.cos(a) * 1.5, z: base.z + Math.sin(a) * 1.5 };
      }),
    [],
  );

  useMemo(() => {
    registerActions([
      ...COSTUMES.filter((c) => c.id !== 'none').map((c) => ({ id: `costume-${c.id}`, label: `Costume: ${c.label}`, onPress: () => onToggleCostume(c.id) })),
      ...ACCESSORIES.filter((a) => a.id !== 'none').map((a) => ({ id: `accessory-${a.id}`, label: `Accessory: ${a.label}`, onPress: () => onToggleAccessory(a.id) })),
      ...EXPRESSIONS.map((e) => ({ id: `expression-${e.id}`, label: `Expression: ${e.label}`, onPress: () => onExpression(e.id) })),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <group>
      <SignText position={[base.x, 3.2, base.z]} rotation={[0, base.signYaw, 0]} fontSize={0.22} maxWidth={3}>
        {'Costume Tree\nTap an ornament to wear it'}
      </SignText>
      {/* the tree trunk and canopy */}
      <mesh position={[base.x, 1.1, base.z]}>
        <cylinderGeometry args={[0.22, 0.32, 2.2, 8]} />
        <meshStandardMaterial color="#6b4a7a" roughness={0.8} />
      </mesh>
      <mesh position={[base.x, 2.6, base.z]}>
        <icosahedronGeometry args={[1.7, 1]} />
        <meshStandardMaterial color="#8a6be0" roughness={0.75} flatShading />
      </mesh>
      {costumeOrnaments.map(({ c, x, y, z }) => {
        const on = draft.costume === c.id;
        return (
          <Pickable key={c.id} id={`costume-${c.id}`} onPick={() => onToggleCostume(c.id)} position={[x, y, z]}>
            <mesh scale={on ? 1.25 : 1}>
              <octahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial color={on ? '#ffd24a' : '#ff8a1f'} emissive={on ? '#ffd24a' : '#000000'} emissiveIntensity={on ? 0.5 : 0} />
            </mesh>
            <Billboard position={[0, 0.34, 0]}>
              <SignText fontSize={0.1} maxWidth={1}>
                {c.label}
              </SignText>
            </Billboard>
          </Pickable>
        );
      })}
      {accessoryOrnaments.map(({ a, x, y, z }) => {
        const on = draft.accessory === a.id;
        return (
          <Pickable key={a.id} id={`accessory-${a.id}`} onPick={() => onToggleAccessory(a.id)} position={[x, y, z]}>
            <mesh scale={on ? 1.25 : 1}>
              <sphereGeometry args={[0.18, 10, 8]} />
              <meshStandardMaterial color={on ? '#ffd24a' : '#7c4dff'} emissive={on ? '#ffd24a' : '#000000'} emissiveIntensity={on ? 0.5 : 0} />
            </mesh>
            <Billboard position={[0, 0.3, 0]}>
              <SignText fontSize={0.1} maxWidth={1}>
                {a.label}
              </SignText>
            </Billboard>
          </Pickable>
        );
      })}
      {bubbles.map(({ e, x, z }) => {
        const on = draft.expression === e.id;
        return (
          <Pickable key={e.id} id={`expression-${e.id}`} onPick={() => onExpression(e.id)} position={[x, 0.5, z]}>
            <mesh scale={on ? 1.2 : 1}>
              <sphereGeometry args={[0.24, 12, 10]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.9} emissive={on ? '#ffd24a' : '#000000'} emissiveIntensity={on ? 0.4 : 0} />
            </mesh>
            <Billboard>
              <SignText position={[0, 0, 0.26]} fontSize={0.14} color="#2a1b5e" outlineWidth={0}>
                {EXPRESSIONS.find((x2) => x2.id === e.id)?.emoji ?? ''}
              </SignText>
            </Billboard>
          </Pickable>
        );
      })}
    </group>
  );
}
