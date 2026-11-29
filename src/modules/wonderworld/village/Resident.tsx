import { CharacterModel } from '@/three/CharacterModel';
import type { AnimationKind, Species } from '@/types';
import { toWorld } from './landmarkSet';
import { villageGround, gatePose } from './villageLayout';

interface Look {
  species: Species;
  color: string;
  accent: string;
  costume?: string;
}

/** Each landmark's resident, as a friend from the HappyHaunts cast. They only appear while their landmark is awake. */
const RESIDENTS: Record<string, Look> = {
  happyhaunts: { species: 'ghost', color: '#ffffff', accent: '#8fe3c0', costume: 'scarf' },
  families: { species: 'pumpkin', color: '#ff8a1f', accent: '#2fbf8f' },
  dreamland: { species: 'cloud', color: '#dff0ff', accent: '#6cc4ff' },
  kindness: { species: 'cat', color: '#ffd9a8', accent: '#ff9bd0' },
  studio: { species: 'bat', color: '#b9a4ff', accent: '#8fe3c0' },
  memory: { species: 'cloud', color: '#fff3c0', accent: '#8fe3c0' },
  wonderfest: { species: 'dragon', color: '#ff9bd8', accent: '#ffd24a' },
};

/** One waving friend standing in front of the awake landmark's door. */
export function Resident({ id, door }: { id: string; door: [number, number, number] }) {
  const look = RESIDENTS[id];
  if (!look) return null;
  const index = ['happyhaunts', 'families', 'dreamland', 'kindness', 'studio', 'memory', 'wonderfest'].indexOf(id);
  const pose = gatePose(index);
  const [x, z] = toWorld(pose, door[0] + 1.3, door[2]);
  const anim: AnimationKind = 'wave';
  return (
    <CharacterModel
      species={look.species}
      color={look.color}
      accent={look.accent}
      costume={look.costume as never}
      animation={anim}
      expression="excited"
      position={[x, villageGround(x, z), z]}
      scale={1.15}
      rotationY={pose.yaw}
    />
  );
}
