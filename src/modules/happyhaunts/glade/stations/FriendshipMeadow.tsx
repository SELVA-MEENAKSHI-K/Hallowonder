import { useMemo } from 'react';
import { CharacterModel } from '@/three/CharacterModel';
import { SignText } from '@/three/world/SignText';
import { Pickable } from '@/three/world/Pickable';
import type { HauntCharacter } from '@/types';
import { STATION_BY_ID } from '../gladeLayout';

const base = STATION_BY_ID.meadow;

interface Props {
  /** Exactly the (at most 2) friends shown this page. */
  visible: HauntCharacter[];
  calm: boolean;
  onPick: (id: string) => void;
}

/** Friendship Meadow: two saved friends stand here at a time (the full, accessible list lives in the HUD), each
 * with their saved shape and dance idle. Tapping one opens its card. */
export function FriendshipMeadow({ visible, calm, onPick }: Props) {
  const slots = useMemo(() => {
    const a = base.signYaw;
    return [
      { x: base.x + Math.cos(a - 0.5) * 1.8, z: base.z + Math.sin(a - 0.5) * 1.8 },
      { x: base.x + Math.cos(a + 0.5) * 1.8, z: base.z + Math.sin(a + 0.5) * 1.8 },
    ];
  }, []);

  return (
    <group>
      <SignText position={[base.x, 2.4, base.z]} rotation={[0, base.signYaw, 0]} fontSize={0.22} maxWidth={3}>
        {'Friendship Meadow\nYour friends live here'}
      </SignText>
      {visible.map((c, i) => (
        <Pickable key={c.id} id={`meadow-${c.id}`} onPick={() => onPick(c.id)} position={[slots[i]?.x ?? base.x, 0, slots[i]?.z ?? base.z]}>
          <group rotation={[0, base.signYaw, 0]}>
            <CharacterModel species={c.species} color={c.color} accent={c.accent} expression={c.expression} animation={c.animation} costume={c.costume} accessory={c.accessory} shape={c.shape} phase={i * 1.7} still={false} />
            <SignText position={[0, 2.1, 0]} fontSize={0.16} maxWidth={2}>
              {calm ? c.name : c.name}
            </SignText>
          </group>
        </Pickable>
      ))}
      {visible.length === 0 && (
        <SignText position={[base.x, 1.4, base.z]} rotation={[0, base.signYaw, 0]} fontSize={0.16} maxWidth={3}>
          {'No friends here yet.\nHatch an egg at the Nest!'}
        </SignText>
      )}
    </group>
  );
}
