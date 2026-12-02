import { useMemo } from 'react';
import { Billboard } from '@react-three/drei';
import { MOVES, TEMPOS } from '@/content/moves';
import { Pickable } from '@/three/world/Pickable';
import { SignText } from '@/three/world/SignText';
import type { MoveId, Tempo } from '@/types';
import { MAX_MOVES } from '@/content/moves';
import { STATION_BY_ID } from '../gladeLayout';

const base = STATION_BY_ID.floor;

interface Props {
  moves: MoveId[];
  tempo: Tempo;
  selected: number | null;
  playing: boolean;
  activeBeat: number;
  onTeach: (id: MoveId) => void;
  onSelectLantern: (i: number | null) => void;
  onRemove: (i: number) => void;
  onTempo: (t: Tempo) => void;
  onShowMe: () => void;
  registerActions: (actions: { id: string; label: string; onPress: () => void }[]) => void;
}

/** Dance Floor: tap a move pad to teach it (to the selected lantern, or the next empty one), tap a lantern to pick
 * it for replacing or to remove it, choose a tempo, and press Show Me to watch the routine and its closing bow. */
export function DanceFloor({ moves, tempo, selected, playing, activeBeat, onTeach, onSelectLantern, onRemove, onTempo, onShowMe, registerActions }: Props) {
  const pads = useMemo(
    () =>
      MOVES.map((m, i) => {
        const a = (i / MOVES.length) * Math.PI * 2 + base.yaw;
        return { m, x: base.x + Math.cos(a) * 2.4, z: base.z + Math.sin(a) * 2.4 };
      }),
    [],
  );
  const lanterns = useMemo(
    () => Array.from({ length: MAX_MOVES }, (_, i) => {
      const t = i / (MAX_MOVES - 1);
      const x = base.x + (t - 0.5) * 3.6;
      const z = base.z + 1.6;
      return { x, z, i };
    }),
    [],
  );
  const tempoStands = useMemo(
    () =>
      TEMPOS.map((t, i) => {
        const a = base.yaw + Math.PI + (i - 1) * 0.5;
        return { t, x: base.x + Math.cos(a) * 1.1, z: base.z - 1.6 + Math.sin(a) * 1.1 };
      }),
    [],
  );

  useMemo(() => {
    registerActions([
      ...MOVES.map((m) => ({ id: `teach-${m.id}`, label: `Add ${m.label}`, onPress: () => onTeach(m.id) })),
      ...Array.from({ length: MAX_MOVES }, (_, i) => ({ id: `lantern-${i}`, label: moves[i] ? `Lantern ${i + 1}: ${moves[i]}. Select to replace or remove.` : `Lantern ${i + 1}: empty`, onPress: () => onSelectLantern(selected === i ? null : i) })),
      ...TEMPOS.map((t) => ({ id: `tempo-${t.id}`, label: `Tempo: ${t.label}`, onPress: () => onTempo(t.id) })),
      { id: 'show-me', label: 'Show me', onPress: onShowMe },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves, selected]);

  return (
    <group>
      <SignText position={[base.x, 2.6, base.z]} rotation={[0, base.signYaw, 0]} fontSize={0.22} maxWidth={3}>
        {'Dance Floor\nTeach up to 8 moves, then Show Me'}
      </SignText>
      <mesh position={[base.x, 0.01, base.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.6, 32]} />
        <meshStandardMaterial color="#2a1b5e" emissive="#7c4dff" emissiveIntensity={0.25} />
      </mesh>
      {pads.map(({ m, x, z }) => (
        <Pickable key={m.id} id={`teach-${m.id}`} onPick={() => onTeach(m.id)} position={[x, 0.15, z]}>
          <mesh>
            <cylinderGeometry args={[0.36, 0.36, 0.12, 16]} />
            <meshStandardMaterial color="#ffd24a" emissive="#ffd24a" emissiveIntensity={0.3} />
          </mesh>
          <Billboard position={[0, 0.3, 0]}>
            <SignText fontSize={0.12} maxWidth={1}>
              {m.label}
            </SignText>
          </Billboard>
        </Pickable>
      ))}
      {lanterns.map(({ x, z, i }) => {
        const move = moves[i];
        const lit = activeBeat === i && playing;
        return (
          <Pickable key={i} id={`lantern-${i}`} onPick={() => onSelectLantern(selected === i ? null : i)} position={[x, 1.6, z]}>
            <mesh scale={selected === i ? 1.2 : 1}>
              <sphereGeometry args={[0.18, 10, 8]} />
              <meshStandardMaterial color={move ? '#ff8a1f' : '#6b5a9a'} emissive={lit ? '#ffffff' : move ? '#ffb35c' : '#000000'} emissiveIntensity={lit ? 1 : move ? 0.5 : 0} transparent opacity={move ? 1 : 0.5} />
            </mesh>
            {move && (
              <Billboard position={[0, -0.32, 0]}>
                <SignText fontSize={0.1} maxWidth={0.8}>
                  {MOVES.find((m) => m.id === move)?.label ?? ''}
                </SignText>
              </Billboard>
            )}
          </Pickable>
        );
      })}
      {selected !== null && moves[selected] && (
        <Pickable id={`remove-${selected}`} onPick={() => onRemove(selected)} position={[lanterns[selected].x, 2.1, lanterns[selected].z]}>
          <Billboard>
            <SignText fontSize={0.14} color="#ffb3b3">
              {'✕ Remove'}
            </SignText>
          </Billboard>
        </Pickable>
      )}
      {tempoStands.map(({ t, x, z }) => (
        <Pickable key={t.id} id={`tempo-${t.id}`} onPick={() => onTempo(t.id)} position={[x, 0.3, z]}>
          <mesh scale={tempo === t.id ? 1.2 : 1}>
            <coneGeometry args={[0.2, 0.5, 8]} />
            <meshStandardMaterial color={tempo === t.id ? '#ffd24a' : '#8a6be0'} />
          </mesh>
          <Billboard position={[0, 0.4, 0]}>
            <SignText fontSize={0.1}>
              {t.label}
            </SignText>
          </Billboard>
        </Pickable>
      ))}
      <Pickable id="show-me" onPick={onShowMe} position={[base.x + Math.sin(base.signYaw) * 3, 0.3, base.z + Math.cos(base.signYaw) * 3]}>
        <mesh>
          <boxGeometry args={[1.1, 0.4, 0.4]} />
          <meshStandardMaterial color={playing ? '#ffd24a' : '#ff8a1f'} />
        </mesh>
        <Billboard position={[0, 0.4, 0]}>
          <SignText fontSize={0.14}>
            {playing ? 'Dancing…' : 'Show me'}
          </SignText>
        </Billboard>
      </Pickable>
    </group>
  );
}
