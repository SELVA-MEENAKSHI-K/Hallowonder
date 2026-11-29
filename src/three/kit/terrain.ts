import * as THREE from 'three';
import { paint } from '@/three/world/geom';

export interface TerrainOptions {
  /** Width and depth of the ground in world units. */
  size: [number, number];
  /** Where the middle of the ground sits on x and z. */
  center?: [number, number];
  /** Segments along width and depth. */
  seg: [number, number];
  /** Ground height at (x, z). The same function should place every prop. */
  height: (x: number, z: number) => number;
  /** Writes the vertex colour for a ground point. */
  colour: (x: number, y: number, z: number, c: THREE.Color) => void;
}

/** A ground mesh from a height function, painted with vertex colours (one draw call). The caller disposes it. */
export function buildTerrain({ size, center = [0, 0], seg, height, colour }: TerrainOptions): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(size[0], size[1], seg[0], seg[1]);
  g.rotateX(-Math.PI / 2);
  g.translate(center[0], 0, center[1]);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  paint(g, colour);
  return g;
}
