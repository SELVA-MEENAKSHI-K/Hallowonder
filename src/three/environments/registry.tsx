import type { ComponentType } from 'react';
import { LondonScene } from './London';
import { DublinScene } from './Dublin';
import { SalemScene } from './Salem';
import { MexicoScene } from './Mexico';
import { TokyoScene } from './Tokyo';
import { FallingLeaves, MagicTree, Pumpkin, Lantern } from '../props';

/** Generic autumn scene used when a destination's sceneId has no dedicated 3D scene yet. */
function GenericAutumnScene() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}><circleGeometry args={[14, 40]} /><meshStandardMaterial color="#7a9a6a" roughness={1} /></mesh>
      {[[-6, -3], [6, -4], [-3, -6], [4, -7]].map((p, i) => <MagicTree key={i} position={[p[0], 0, p[1]]} scale={1.4} leaf={['#e0702a', '#ffb300', '#c24a3a', '#d98a2a'][i]} glow={0.1} />)}
      {[[-3, 1], [3, -1], [-1, -2]].map((p, i) => <Pumpkin key={i} position={[p[0], 0.3, p[1]]} scale={0.5} />)}
      <Lantern position={[0, 1.2, -2]} scale={1.5} />
      <FallingLeaves count={28} area={14} height={6} seed={4} />
    </group>
  );
}

/**
 * sceneId → 3D scene. To add a new dedicated environment, create a component and register it here.
 * Any destination whose sceneId is not registered still works and renders GenericAutumnScene.
 */
export const SCENE_REGISTRY: Record<string, ComponentType> = {
  london: LondonScene,
  dublin: DublinScene,
  salem: SalemScene,
  mexico: MexicoScene,
  tokyo: TokyoScene,
};

export function resolveScene(sceneId: string): ComponentType {
  return SCENE_REGISTRY[sceneId] ?? GenericAutumnScene;
}
